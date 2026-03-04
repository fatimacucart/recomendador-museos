from __future__ import annotations

from dataclasses import dataclass
from urllib.parse import quote_plus

import httpx

from backend.config import settings
from backend.models import Review

YELP_BASE = "https://api.yelp.com/v3"


@dataclass(slots=True)
class YelpProvider:
    api_key: str = settings.yelp_api_key

    async def get_reviews(self, *, place_name: str, lat: float, lng: float, limit: int = 5) -> list[Review]:
        if not self.api_key or not place_name:
            return []

        headers = {"Authorization": f"Bearer {self.api_key}"}
        params = {
            "term": place_name,
            "latitude": lat,
            "longitude": lng,
            "categories": "museums",
            "limit": 3,
            "sort_by": "best_match",
        }

        async with httpx.AsyncClient(timeout=20.0) as client:
            search = await client.get(f"{YELP_BASE}/businesses/search", params=params, headers=headers)
            if search.status_code >= 400:
                return []
            data = search.json()
            businesses = data.get("businesses", [])
            if not businesses:
                return []

            business_id = businesses[0].get("id")
            if not business_id:
                return []

            reviews_resp = await client.get(f"{YELP_BASE}/businesses/{quote_plus(business_id)}/reviews", headers=headers)
            if reviews_resp.status_code >= 400:
                return []
            rdata = reviews_resp.json()

        out: list[Review] = []
        for r in rdata.get("reviews", [])[:limit]:
            out.append(
                Review(
                    source="yelp",
                    rating=float(r.get("rating")) if r.get("rating") is not None else None,
                    text=r.get("text", ""),
                    timestamp=r.get("time_created"),
                )
            )
        return out
