from __future__ import annotations

from backend.models import UserRequest
from backend.pipeline_museums import MuseumRecommendationPipeline


async def recommend_museums(payload: dict) -> list[dict]:
    user = UserRequest(
        museum_type=str(payload.get("museumType", "")).strip().lower(),
        pricing=str(payload.get("pricing", "")).strip().lower(),
        lat=float(payload["lat"]),
        lng=float(payload["lng"]),
    )
    pipeline = MuseumRecommendationPipeline()
    return await pipeline.recommend(user)
