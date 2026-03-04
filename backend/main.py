from __future__ import annotations

from typing import Literal

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from backend.service import recommend_museums


class RecommendMuseumsRequest(BaseModel):
    museumType: str = Field(..., min_length=1)
    pricing: Literal['free', 'paid']
    lat: float
    lng: float
    experiencePreference: str | None = None


class RecommendMuseumsResponse(BaseModel):
    top: list[dict]


app = FastAPI(title='Museum Recommender API', version='1.0.0')

app.add_middleware(
    CORSMiddleware,
    allow_origins=['*'],
    allow_credentials=True,
    allow_methods=['*'],
    allow_headers=['*'],
)


@app.get('/health')
async def health() -> dict[str, str]:
    return {'status': 'ok'}


@app.post('/recommend-museums', response_model=RecommendMuseumsResponse)
async def recommend_museums_endpoint(payload: RecommendMuseumsRequest) -> RecommendMuseumsResponse:
    try:
        top = await recommend_museums(payload.model_dump())
        return RecommendMuseumsResponse(top=top)
    except Exception as exc:  # pragma: no cover
        raise HTTPException(status_code=500, detail=f'Failed to generate recommendations: {exc}') from exc
