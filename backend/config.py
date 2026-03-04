from __future__ import annotations

import os
from dataclasses import dataclass
from pathlib import Path

from dotenv import load_dotenv

# Load backend-local env file if present.
load_dotenv(Path(__file__).resolve().parent / '.env')


def _as_bool(value: str | None, *, default: bool = False) -> bool:
    if value is None:
        return default
    return value.strip().lower() in {'1', 'true', 'yes', 'on'}


@dataclass(slots=True)
class Settings:
    google_places_api_key: str = os.getenv('GOOGLE_PLACES_API_KEY', '')
    tripadvisor_api_key: str = os.getenv('TRIPADVISOR_API_KEY', '')
    yelp_api_key: str = os.getenv('YELP_API_KEY', '')

    llm_provider: str = os.getenv('LLM_PROVIDER', 'gemini')
    llm_model: str = os.getenv('LLM_MODEL', 'gemini-2.0-flash')
    gemini_api_key: str = os.getenv('GEMINI_API_KEY', '')
    llm_use_mock: bool = _as_bool(os.getenv('LLM_USE_MOCK'), default=False)


settings = Settings()
