from __future__ import annotations

import asyncio
import json

from backend.models import UserRequest
from backend.pipeline_museums import MuseumRecommendationPipeline


async def main() -> None:
    pipeline = MuseumRecommendationPipeline()
    request = UserRequest(
        museum_type="science",
        pricing="free",
        lat=39.4699,
        lng=-0.3763,
    )
    recommendations = await pipeline.recommend(request)
    print(json.dumps(recommendations, indent=2, ensure_ascii=False))


if __name__ == "__main__":
    asyncio.run(main())
