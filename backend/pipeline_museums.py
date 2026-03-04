from __future__ import annotations

import asyncio
import json
import math

from backend.llm import LLMClient, get_default_llm_client
from backend.models import MuseumSignals, PlaceCandidate, RankedMuseum, Review, StructuredPreferences, UserRequest
from backend.providers.google_places import GooglePlacesProvider
from backend.providers.tripadvisor import TripAdvisorProvider
from backend.providers.yelp import YelpProvider


class MuseumRecommendationPipeline:
    """7-step deterministic/LLM pipeline for museum recommendations."""

    def __init__(
        self,
        *,
        google_provider: GooglePlacesProvider | None = None,
        tripadvisor_provider: TripAdvisorProvider | None = None,
        yelp_provider: YelpProvider | None = None,
        llm_client: LLMClient | None = None,
    ) -> None:
        self.google = google_provider or GooglePlacesProvider()
        self.tripadvisor = tripadvisor_provider or TripAdvisorProvider()
        self.yelp = yelp_provider or YelpProvider()
        self.llm = llm_client or get_default_llm_client()

    # A
    async def search_places(self, user: UserRequest) -> list[PlaceCandidate]:
        query = f"{user.museum_type} museum"
        raw_places = await self.google.search_places(query=query, lat=user.lat, lng=user.lng, limit=15)
        candidates: list[PlaceCandidate] = []

        for place in raw_places[:15]:
            normalized_price = self._normalize_pricing(place.get("pricing"))
            candidates.append(
                PlaceCandidate(
                    place_id=place["place_id"],
                    name=place.get("name", ""),
                    address=place.get("address", ""),
                    lat=float(place.get("lat", 0.0)),
                    lng=float(place.get("lng", 0.0)),
                    rating=float(place.get("rating", 0.0)),
                    user_rating_count=int(place.get("userRatingCount", 0)),
                    photos=list(place.get("photos", [])),
                    phone=place.get("phone"),
                    pricing=normalized_price,
                )
            )
        return candidates

    # B
    def pre_filter(self, candidates: list[PlaceCandidate], user: UserRequest) -> list[PlaceCandidate]:
        filtered: list[PlaceCandidate] = []
        for c in candidates:
            if c.rating < 3.5:
                continue
            if user.pricing in {"free", "paid"} and c.pricing and c.pricing != user.pricing:
                continue
            filtered.append(c)

        filtered.sort(
            key=lambda c: c.rating * math.log10(c.user_rating_count + 1),
            reverse=True,
        )
        return filtered[:10]

    # C
    async def fetch_reviews(self, candidates: list[PlaceCandidate]) -> dict[str, list[Review]]:
        async def fetch_one(place: PlaceCandidate) -> tuple[str, list[Review], dict[str, int]]:
            google_task = self.google.get_reviews(place_id=place.place_id, limit=5)
            ta_task = self.tripadvisor.get_reviews(place_name=place.name, lat=place.lat, lng=place.lng, limit=5)
            yelp_task = self.yelp.get_reviews(place_name=place.name, lat=place.lat, lng=place.lng, limit=5)
            g_reviews, ta_reviews, y_reviews = await asyncio.gather(google_task, ta_task, yelp_task)
            merged = [*g_reviews[:5], *ta_reviews[:5], *y_reviews[:5]]
            return place.place_id, merged, {
                "google": len(g_reviews[:5]),
                "tripadvisor": len(ta_reviews[:5]),
                "yelp": len(y_reviews[:5]),
            }

        rows = await asyncio.gather(*(fetch_one(p) for p in candidates))
        self._source_counts = {place_id: counts for place_id, _, counts in rows}
        return {place_id: reviews for place_id, reviews, _ in rows}

    # D
    async def translate_preferences(self, user: UserRequest) -> StructuredPreferences:
        system = (
            "Translate user museum preferences to structured JSON with keys: "
            "focus_keywords, preferred_experience, pricing_intent."
        )
        payload = {
            "museumType": user.museum_type,
            "pricing": user.pricing,
            "location": {"lat": user.lat, "lng": user.lng},
        }
        data = await self.llm.complete_json(system=system, user=json.dumps(payload))

        raw_keywords = data.get("focus_keywords", [])
        if isinstance(raw_keywords, list):
            focus_keywords = [str(k) for k in raw_keywords if str(k).strip()]
        elif isinstance(raw_keywords, str):
            focus_keywords = [k.strip() for k in raw_keywords.split(",") if k.strip()]
        else:
            focus_keywords = []

        raw_pref = data.get("preferred_experience", {})
        if isinstance(raw_pref, dict):
            preferred_experience = {str(k): bool(v) for k, v in raw_pref.items()}
        elif isinstance(raw_pref, list):
            preferred_experience = {str(k): True for k in raw_pref if str(k).strip()}
        else:
            preferred_experience = {}

        raw_pricing = data.get("pricing_intent")
        pricing_intent = str(raw_pricing).lower() if raw_pricing is not None else None
        if pricing_intent not in {"free", "paid"}:
            pricing_intent = user.pricing if user.pricing in {"free", "paid"} else None

        return StructuredPreferences(
            focus_keywords=focus_keywords,
            preferred_experience=preferred_experience,
            pricing_intent=pricing_intent,
        )

    # E
    async def extract_signals(self, reviews_by_place: dict[str, list[Review]]) -> dict[str, MuseumSignals]:
        system = (
            "Extract structured signals from museum reviews. "
            "Return JSON: {museums:[{place_id,sentiment_score,experience_tags,crowd_level,"
            "accessibility_mentions,pricing_mentions,red_flags}]}"
        )

        payload = {
            "museums": [
                {
                    "place_id": place_id,
                    "reviews": [{"source": r.source, "rating": r.rating, "text": r.text} for r in reviews],
                }
                for place_id, reviews in reviews_by_place.items()
            ]
        }
        data = await self.llm.complete_json(system=system, user=json.dumps(payload))

        result: dict[str, MuseumSignals] = {}
        for row in data.get("museums", []):
            result[row["place_id"]] = MuseumSignals(
                sentiment_score=float(row.get("sentiment_score", 0.5)),
                experience_tags=list(row.get("experience_tags", [])),
                crowd_level=row.get("crowd_level", "unknown"),
                accessibility_mentions=list(row.get("accessibility_mentions", [])),
                pricing_mentions=row.get("pricing_mentions"),
                red_flags=list(row.get("red_flags", [])),
            )

        for place_id in reviews_by_place:
            result.setdefault(place_id, MuseumSignals())
        return result

    # F
    def score_and_rank(
        self,
        candidates: list[PlaceCandidate],
        preferences: StructuredPreferences,
        signals: dict[str, MuseumSignals],
    ) -> list[RankedMuseum]:
        ranked: list[RankedMuseum] = []

        max_reviews = max((c.user_rating_count for c in candidates), default=1)
        for c in candidates:
            s = signals.get(c.place_id, MuseumSignals())

            rating_component = (c.rating / 5.0) * 0.35
            volume_component = (math.log10(c.user_rating_count + 1) / math.log10(max_reviews + 1)) * 0.20
            sentiment_component = s.sentiment_score * 0.20
            pref_component = self._preference_match(c, s, preferences) * 0.15
            tag_component = self._tag_match(s.experience_tags, preferences.focus_keywords) * 0.10

            pricing_bonus = 0.08 if self._pricing_matches(c.pricing, s.pricing_mentions, preferences.pricing_intent) else 0.0
            red_flag_penalty = 0.05 * len(s.red_flags)

            final_score = rating_component + volume_component + sentiment_component + pref_component + tag_component + pricing_bonus - red_flag_penalty

            ranked.append(
                RankedMuseum(
                    place=c,
                    score=max(final_score, 0.0),
                    tags=s.experience_tags[:5],
                    why="",
                    signals=s,
                    sources=self._source_counts.get(c.place_id, {"google": 0, "tripadvisor": 0, "yelp": 0}),
                )
            )

        ranked.sort(key=lambda x: x.score, reverse=True)
        return ranked[:5]

    # G
    async def enrich_top5(self, ranked: list[RankedMuseum]) -> list[RankedMuseum]:
        system = (
            "Enrich top museum recommendations with JSON {top5:[{place_id,tagline,why,tags,best_for,tips}]}."
        )
        payload = {
            "top5": [
                {
                    "place_id": item.place.place_id,
                    "name": item.place.name,
                    "score": item.score,
                    "tags": item.tags,
                    "signals": {
                        "sentiment_score": item.signals.sentiment_score,
                        "experience_tags": item.signals.experience_tags,
                        "crowd_level": item.signals.crowd_level,
                        "red_flags": item.signals.red_flags,
                    },
                }
                for item in ranked
            ]
        }

        data = await self.llm.complete_json(system=system, user=json.dumps(payload))
        by_id = {row["place_id"]: row for row in data.get("top5", [])}

        for item in ranked:
            enrich = by_id.get(item.place.place_id, {})
            merged_tags = list(dict.fromkeys([*item.tags, *enrich.get("tags", [])]))
            item.tags = merged_tags[:6]
            why = enrich.get("why") or "Strong review profile and preference fit."
            tips = enrich.get("tips")
            item.why = f"{why} Tips: {tips}" if tips else why
        return ranked

    async def recommend(self, user: UserRequest) -> list[dict]:
        # A
        candidates = await self.search_places(user)
        # B
        filtered = self.pre_filter(candidates, user)
        if not filtered:
            return []

        # C + D in parallel (independent)
        reviews_task = self.fetch_reviews(filtered)
        prefs_task = self.translate_preferences(user)
        reviews_by_place, prefs = await asyncio.gather(reviews_task, prefs_task)

        # E
        signals = await self.extract_signals(reviews_by_place)
        # F
        top5 = self.score_and_rank(filtered, prefs, signals)
        # G
        enriched = await self.enrich_top5(top5)

        return [r.to_output() for r in enriched]

    @staticmethod
    def _normalize_pricing(raw: str | None) -> str | None:
        if not raw:
            return None
        value = raw.strip().lower()
        if value in {"free", "no cost", "gratis", "$0"}:
            return "free"
        if value in {"paid", "ticketed", "entry fee", "$$", "$", "$$$"}:
            return "paid"
        return None

    @staticmethod
    def _tag_match(experience_tags: list[str], focus_keywords: list[str]) -> float:
        if not experience_tags or not focus_keywords:
            return 0.0
        exp = {t.lower() for t in experience_tags}
        keys = {k.lower() for k in focus_keywords}
        return min(len(exp & keys) / max(len(keys), 1), 1.0)

    @staticmethod
    def _pricing_matches(place_pricing: str | None, mention: str | None, intent: str | None) -> bool:
        if not intent:
            return False
        normalized_mentions: set[str] = set()
        if isinstance(mention, str):
            normalized_mentions.add(mention.lower())
        elif isinstance(mention, list):
            normalized_mentions.update(str(m).lower() for m in mention)
        elif mention is not None:
            normalized_mentions.add(str(mention).lower())

        candidates = set(normalized_mentions)
        if place_pricing:
            candidates.add(place_pricing.lower())
        return intent.lower() in candidates

    @staticmethod
    def _preference_match(
        candidate: PlaceCandidate,
        signal: MuseumSignals,
        preferences: StructuredPreferences,
    ) -> float:
        score = 0.0
        preferred = preferences.preferred_experience
        tags = {t.lower() for t in signal.experience_tags}

        if preferred.get("interactive") and "interactive" in tags:
            score += 0.30
        if preferred.get("family_friendly") and "family-friendly" in tags:
            score += 0.30
        if preferred.get("quiet") and signal.crowd_level in {"low", "quiet"}:
            score += 0.20
        if preferred.get("guided_tours") and "guided" in tags:
            score += 0.20

        if candidate.rating >= 4.5:
            score += 0.05
        return min(score, 1.0)

