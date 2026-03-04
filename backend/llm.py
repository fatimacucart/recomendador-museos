from __future__ import annotations

import json
import re
from typing import Protocol

import httpx

from backend.config import settings


class LLMClient(Protocol):
    async def complete_json(self, *, system: str, user: str) -> dict: ...


class MockLLMClient:
    """Fallback for local development when no LLM backend is configured."""

    async def complete_json(self, *, system: str, user: str) -> dict:
        # Deterministic defaults preserve pipeline behavior without external calls.
        if "translate user museum preferences" in system.lower():
            return {
                "focus_keywords": ["exhibition", "museum", "gallery"],
                "preferred_experience": {
                    "interactive": True,
                    "family_friendly": True,
                    "quiet": False,
                    "guided_tours": True,
                },
                "pricing_intent": "free" if "free" in user.lower() else "paid",
            }
        if "extract structured signals" in system.lower():
            museums = []
            payload = json.loads(user)
            for museum in payload.get("museums", []):
                museums.append(
                    {
                        "place_id": museum["place_id"],
                        "sentiment_score": 0.75,
                        "experience_tags": ["educational", "family-friendly"],
                        "crowd_level": "medium",
                        "accessibility_mentions": [],
                        "pricing_mentions": None,
                        "red_flags": [],
                    }
                )
            return {"museums": museums}
        if "enrich top museum recommendations" in system.lower():
            payload = json.loads(user)
            enriched = []
            for item in payload.get("top5", []):
                enriched.append(
                    {
                        "place_id": item["place_id"],
                        "tagline": f"A strong choice for {item['name']}",
                        "why": "High rating, solid review signals, and good preference alignment.",
                        "tags": item.get("tags", []),
                        "best_for": "general museum visitors",
                        "tips": "Go early to reduce queue times.",
                    }
                )
            return {"top5": enriched}
        return {}


class GeminiLLMClient:
    """Gemini JSON client using Google Generative Language API."""

    def __init__(self, *, api_key: str, model: str) -> None:
        if not api_key:
            raise ValueError("GEMINI_API_KEY is required for GeminiLLMClient.")
        self.api_key = api_key
        self.model = model

    async def complete_json(self, *, system: str, user: str) -> dict:
        url = (
            f"https://generativelanguage.googleapis.com/v1beta/models/"
            f"{self.model}:generateContent?key={self.api_key}"
        )
        payload = {
            "system_instruction": {
                "parts": [{"text": system}],
            },
            "contents": [
                {
                    "role": "user",
                    "parts": [{"text": user}],
                }
            ],
            "generationConfig": {
                "response_mime_type": "application/json",
                "temperature": 0.2,
            },
        }

        async with httpx.AsyncClient(timeout=40.0) as client:
            resp = await client.post(url, json=payload)
            resp.raise_for_status()
            data = resp.json()

        text = self._extract_text(data)
        return self._parse_json(text)

    @staticmethod
    def _extract_text(raw: dict) -> str:
        try:
            return raw["candidates"][0]["content"]["parts"][0]["text"]
        except (KeyError, IndexError, TypeError) as exc:
            raise ValueError(f"Unexpected Gemini response shape: {raw}") from exc

    @staticmethod
    def _parse_json(text: str) -> dict:
        try:
            return json.loads(text)
        except json.JSONDecodeError:
            # Fallback if model wraps JSON with extra text.
            match = re.search(r"\{.*\}", text, flags=re.DOTALL)
            if not match:
                raise ValueError(f"Gemini response is not valid JSON: {text}")
            return json.loads(match.group(0))


def get_default_llm_client() -> LLMClient:
    """Default LLM client selection for the pipeline."""
    if settings.llm_use_mock:
        return MockLLMClient()

    provider = settings.llm_provider.lower()
    if provider != "gemini":
        raise ValueError(f"Unsupported LLM_PROVIDER='{settings.llm_provider}'. Only 'gemini' is supported.")

    if not settings.gemini_api_key:
        raise ValueError("GEMINI_API_KEY is missing. Set it in backend/.env or enable LLM_USE_MOCK=true.")

    return GeminiLLMClient(api_key=settings.gemini_api_key, model=settings.llm_model)
