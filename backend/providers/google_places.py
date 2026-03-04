from __future__ import annotations

from dataclasses import dataclass

import httpx

from backend.config import settings
from backend.models import Review

GOOGLE_PLACES_BASE = "https://places.googleapis.com/v1"


@dataclass(slots=True)
class GooglePlacesProvider:
    api_key: str = settings.google_places_api_key

    async def search_places(self, *, query: str, lat: float, lng: float, limit: int = 15) -> list[dict]:
        if not self.api_key:
            return []

        payload = {
            "textQuery": query,
            "maxResultCount": max(1, min(limit, 20)),
            "locationBias": {
                "circle": {
                    "center": {"latitude": lat, "longitude": lng},
                    "radius": 12000.0,
                }
            },
            "languageCode": "en",
        }
        field_mask = ",".join(
            [
                "places.id",
                "places.name",
                "places.displayName",
                "places.formattedAddress",
                "places.location",
                "places.rating",
                "places.userRatingCount",
                "places.photos",
                "places.nationalPhoneNumber",
                "places.priceLevel",
            ]
        )

        headers = {
            "Content-Type": "application/json",
            "X-Goog-Api-Key": self.api_key,
            "X-Goog-FieldMask": field_mask,
        }

        async with httpx.AsyncClient(timeout=20.0) as client:
            resp = await client.post(f"{GOOGLE_PLACES_BASE}/places:searchText", json=payload, headers=headers)
            resp.raise_for_status()
            data = resp.json()

        places = data.get("places", [])
        out: list[dict] = []
        for p in places[:limit]:
            photos = [self._photo_url(ph.get("name")) for ph in p.get("photos", []) if ph.get("name")]
            location = p.get("location", {})
            out.append(
                {
                    "place_id": p.get("id") or p.get("name", "").replace("places/", ""),
                    "name": (p.get("displayName") or {}).get("text", ""),
                    "address": p.get("formattedAddress", ""),
                    "lat": float(location.get("latitude", 0.0)),
                    "lng": float(location.get("longitude", 0.0)),
                    "rating": float(p.get("rating", 0.0)),
                    "userRatingCount": int(p.get("userRatingCount", 0)),
                    "photos": photos,
                    "phone": p.get("nationalPhoneNumber"),
                    "pricing": self._normalize_google_price(p.get("priceLevel")),
                }
            )
        return out

    async def get_reviews(self, *, place_id: str, limit: int = 5) -> list[Review]:
        if not self.api_key or not place_id:
            return []

        headers = {
            "X-Goog-Api-Key": self.api_key,
            "X-Goog-FieldMask": "reviews",
        }
        async with httpx.AsyncClient(timeout=20.0) as client:
            resp = await client.get(f"{GOOGLE_PLACES_BASE}/places/{place_id}", headers=headers)
            if resp.status_code >= 400:
                return []
            data = resp.json()

        reviews: list[Review] = []
        for r in data.get("reviews", [])[:limit]:
            txt = (r.get("text") or {}).get("text", "")
            reviews.append(
                Review(
                    source="google",
                    rating=float(r.get("rating")) if r.get("rating") is not None else None,
                    text=txt,
                    timestamp=r.get("publishTime"),
                )
            )
        return reviews

    def _photo_url(self, photo_name: str) -> str:
        return f"{GOOGLE_PLACES_BASE}/{photo_name}/media?maxHeightPx=720&key={self.api_key}"

    @staticmethod
    def _normalize_google_price(price_level: str | None) -> str | None:
        if not price_level:
            return None
        value = str(price_level).upper()
        if value in {"PRICE_LEVEL_FREE"}:
            return "free"
        if value.startswith("PRICE_LEVEL_"):
            return "paid"
        return None
