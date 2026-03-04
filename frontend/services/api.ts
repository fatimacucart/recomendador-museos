import { recommendMuseums as recommendMuseumsMock } from './mockBackend';
import { Museum, MuseumPricing } from '../types/museum';

const BASE_URL = process.env.EXPO_PUBLIC_BACKEND_URL ?? 'http://localhost:8000';
const USE_MOCK = (process.env.EXPO_PUBLIC_USE_MOCK_BACKEND ?? 'false').toLowerCase() === 'true';

const VALENCIA_LAT = 39.4699;
const VALENCIA_LNG = -0.3763;

interface RecommendMuseumsInput {
  museumType: string;
  pricing: 'free' | 'paid';
  lat: number;
  lng: number;
}

function normalizePricing(value: unknown): MuseumPricing {
  const v = String(value ?? '').toLowerCase();
  if (v === 'free') return 'free';
  if (v === 'paid') return 'paid';
  return 'unknown';
}

function estimateDistanceMeters(fromLat: number, fromLng: number, toLat: number, toLng: number): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(toLat - fromLat);
  const dLng = toRad(toLng - fromLng);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(fromLat)) * Math.cos(toRad(toLat)) * Math.sin(dLng / 2) ** 2;
  return Math.round(2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

function sanitize(raw: Record<string, unknown>, userLat: number, userLng: number): Museum {
  const id = String(raw.id ?? raw.place_id ?? Math.random().toString(36).slice(2));
  const lat = Number(raw.lat ?? VALENCIA_LAT);
  const lng = Number(raw.lng ?? VALENCIA_LNG);
  const signalsRaw = (raw.signals ?? {}) as Record<string, unknown>;
  const sourcesRaw = (raw.sources ?? {}) as Record<string, unknown>;

  return {
    id,
    name: String(raw.name ?? ''),
    address: String(raw.address ?? ''),
    lat,
    lng,
    rating: Math.round(Number(raw.rating ?? 0) * 10) / 10,
    totalRatings: Math.round(Number(raw.total_ratings ?? raw.totalRatings ?? 0)),
    photoUrl:
      String(raw.photo_url ?? raw.photoUrl ?? '') ||
      `https://picsum.photos/seed/museum-${id}/800/600`,
    phone: String(raw.phone ?? ''),
    tags: Array.isArray(raw.tags) ? (raw.tags as unknown[]).map(String) : [],
    why: String(raw.why ?? ''),
    score: Number(raw.score ?? 0),
    pricing: normalizePricing((signalsRaw.pricing_mentions ?? raw.pricing) as unknown),
    signals: {
      sentiment_score: Number(signalsRaw.sentiment_score ?? 0.5),
      experience_tags: Array.isArray(signalsRaw.experience_tags) ? (signalsRaw.experience_tags as unknown[]).map(String) : [],
      crowd_level: String(signalsRaw.crowd_level ?? 'unknown'),
      accessibility_mentions: Array.isArray(signalsRaw.accessibility_mentions)
        ? (signalsRaw.accessibility_mentions as unknown[]).map(String)
        : [],
      pricing_mentions: signalsRaw.pricing_mentions ? String(signalsRaw.pricing_mentions) : null,
      red_flags: Array.isArray(signalsRaw.red_flags) ? (signalsRaw.red_flags as unknown[]).map(String) : [],
    },
    sources: {
      google: Number(sourcesRaw.google ?? 0),
      tripadvisor: Number(sourcesRaw.tripadvisor ?? 0),
      yelp: Number(sourcesRaw.yelp ?? 0),
    },
    distanceM: estimateDistanceMeters(userLat, userLng, lat, lng),
  };
}

export async function recommendMuseums(input: RecommendMuseumsInput): Promise<{ top: Museum[] }> {
  if (USE_MOCK) {
    return recommendMuseumsMock(input);
  }

  const res = await fetch(`${BASE_URL}/recommend-museums`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      museumType: input.museumType,
      pricing: input.pricing,
      lat: input.lat,
      lng: input.lng,
    }),
  });

  if (!res.ok) {
    const detail = await res.text();
    if (process.env.EXPO_PUBLIC_FALLBACK_TO_MOCK === 'true') {
      return recommendMuseumsMock(input);
    }
    throw new Error(`Backend error ${res.status}: ${detail}`);
  }

  const data = await res.json();
  const list: Record<string, unknown>[] = data.top ?? data ?? [];
  return { top: list.map((item) => sanitize(item, input.lat, input.lng)).slice(0, 5) };
}

export function getFallbackLocation(): { lat: number; lng: number } {
  return { lat: VALENCIA_LAT, lng: VALENCIA_LNG };
}

export interface VoteData {
  likes: number;
  dislikes: number;
  userVote: number;
}

export async function castVote(_restaurantId: string, vote: 1 | -1): Promise<{ status: string; vote: number }> {
  return { status: 'disabled', vote };
}

export async function getVotesBatch(_ids: string[]): Promise<Record<string, VoteData>> {
  return {};
}
