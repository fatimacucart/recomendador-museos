# Museum Recommender Backend

Deterministic + targeted-LLM 7-step recommendation pipeline for museums.

## Pipeline

- `A search_places()` (Python)
- `B pre_filter()` (Python)
- `C fetch_reviews()` (Python + parallel API calls)
- `D translate_preferences()` (LLM call #1)
- `E extract_signals()` (LLM call #2, batch)
- `F score_and_rank()` (Python)
- `G enrich_top5()` (LLM call #3)

## Quick start

```powershell
python -m compileall backend
python backend\run_pipeline.py
```

## Input model

```json
{
  "museumType": "science",
  "pricing": "free",
  "lat": 39.4699,
  "lng": -0.3763
}
```

## Final output fields

Each top-5 item contains:

- `name`
- `address`
- `lat`
- `lng`
- `rating`
- `total_ratings`
- `photo_url`
- `phone`
- `tags`
- `why`
- `score`
- `signals`
- `sources`

## Notes

Provider adapters in `backend/providers/` are scaffolded and ready to be wired to real Google Places, TripAdvisor, and Yelp APIs.

