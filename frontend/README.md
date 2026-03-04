# Museum Recommender Frontend (Expo Router)

Flow keeps the same wizard architecture:

1. `/(flow)/category` -> museum type
2. `/(flow)/price` -> free/paid
3. `/(flow)/details` -> confirm filters + Use my location
4. `/(flow)/results` -> ranked Top 5 cards
5. `/(flow)/results-map` -> map + bottom sheet

## Environment

```env
EXPO_PUBLIC_BACKEND_URL=http://localhost:8000
EXPO_PUBLIC_USE_MOCK_BACKEND=true
EXPO_PUBLIC_FALLBACK_TO_MOCK=true
```

## Run

```bash
cd frontend
npm install
npm run start
```

Use `npm run web` for browser testing.
