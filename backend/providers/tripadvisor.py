from __future__ import annotations

from dataclasses import dataclass

import httpx

from backend.config import settings
from backend.models import Review

TRIPADVISOR_BASE = "https://api.content.tripadvisor.com/api/v1"


@dataclass(slots=True)
class TripAdvisorProvider:
    api_key: str = settings.tripadvisor_api_key

    async def get_reviews(self, *, place_name: str, lat: float, lng: float, limit: int = 5) -> list[Review]:
        if not self.api_key or not place_name:
            return []

        search_params = {
            "key": self.api_key,
            "searchQuery": place_name,
            "latLong": f"{lat},{lng}",
            "category": "attractions",
            "language": "en",
        }

        async with httpx.AsyncClient(timeout=20.0) as client:
            search_resp = await client.get(f"{TRIPADVISOR_BASE}/location/search", params=search_params)
            if search_resp.status_code >= 400:
                return []
            search_data = search_resp.json()
            candidates = search_data.get("data", [])
            if not candidates:
                return []

            location_id = str(candidates[0].get("location_id") or "")
            if not location_id:
                return []

            reviews_params = {
                "key": self.api_key,
                "language": "en",
                "limit": min(max(limit, 1), 10),
            }
            reviews_resp = await client.get(f"{TRIPADVISOR_BASE}/location/{location_id}/reviews", params=reviews_params)
            if reviews_resp.status_code >= 400:
                return []
            reviews_data = reviews_resp.json()

        out: list[Review] = []
        for r in reviews_data.get("data", [])[:limit]:
            out.append(
                Review(
                    source="tripadvisor",
                    rating=float(r.get("rating")) if r.get("rating") is not None else None,
                    text=r.get("text", ""),
                    timestamp=r.get("published_date"),
                )
            )
        return out
