from __future__ import annotations

from dataclasses import dataclass, field
from typing import Any


@dataclass(slots=True)
class UserRequest:
    museum_type: str
    pricing: str
    lat: float
    lng: float


@dataclass(slots=True)
class PlaceCandidate:
    place_id: str
    name: str
    address: str
    lat: float
    lng: float
    rating: float
    user_rating_count: int
    photos: list[str] = field(default_factory=list)
    phone: str | None = None
    pricing: str | None = None


@dataclass(slots=True)
class Review:
    source: str
    rating: float | None
    text: str
    timestamp: str | None = None


@dataclass(slots=True)
class MuseumSignals:
    sentiment_score: float = 0.5
    experience_tags: list[str] = field(default_factory=list)
    crowd_level: str = "unknown"
    accessibility_mentions: list[str] = field(default_factory=list)
    pricing_mentions: str | None = None
    red_flags: list[str] = field(default_factory=list)


@dataclass(slots=True)
class StructuredPreferences:
    focus_keywords: list[str] = field(default_factory=list)
    preferred_experience: dict[str, bool] = field(default_factory=dict)
    pricing_intent: str | None = None


@dataclass(slots=True)
class RankedMuseum:
    place: PlaceCandidate
    score: float
    tags: list[str]
    why: str
    signals: MuseumSignals
    sources: dict[str, int]

    def to_output(self) -> dict[str, Any]:
        return {
            "name": self.place.name,
            "address": self.place.address,
            "lat": self.place.lat,
            "lng": self.place.lng,
            "rating": self.place.rating,
            "total_ratings": self.place.user_rating_count,
            "photo_url": self.place.photos[0] if self.place.photos else None,
            "phone": self.place.phone,
            "tags": self.tags,
            "why": self.why,
            "score": round(self.score, 4),
            "signals": {
                "sentiment_score": self.signals.sentiment_score,
                "experience_tags": self.signals.experience_tags,
                "crowd_level": self.signals.crowd_level,
                "accessibility_mentions": self.signals.accessibility_mentions,
                "pricing_mentions": self.signals.pricing_mentions,
                "red_flags": self.signals.red_flags,
            },
            "sources": self.sources,
        }
