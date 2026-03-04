import { Museum } from '../types/museum';

interface RecommendMuseumsInput {
  museumType: string;
  pricing: 'free' | 'paid';
  lat: number;
  lng: number;
}

const MUSEUMS: Museum[] = [
  {
    id: 'm1',
    name: 'City Science Museum',
    address: 'Avinguda del Professor Lopez Pinero 7, Valencia',
    lat: 39.4549,
    lng: -0.3506,
    rating: 4.7,
    totalRatings: 4250,
    photoUrl: 'https://picsum.photos/seed/museum-science-1/800/600',
    phone: '+34 961 97 46 86',
    tags: ['interactive', 'educational', 'family-friendly'],
    why: 'Highly rated for interactive exhibitions and strong review sentiment.',
    score: 0.95,
    pricing: 'paid',
    signals: {
      sentiment_score: 0.93,
      experience_tags: ['interactive', 'educational', 'family-friendly'],
      crowd_level: 'medium',
      accessibility_mentions: ['wheelchair access'],
      pricing_mentions: 'paid',
      red_flags: [],
    },
    sources: { google: 5, tripadvisor: 4, yelp: 3 },
    distanceM: 0,
  },
  {
    id: 'm2',
    name: 'Museum of Fine Arts',
    address: 'Carrer de Sant Pius V 9, Valencia',
    lat: 39.4791,
    lng: -0.3696,
    rating: 4.6,
    totalRatings: 3102,
    photoUrl: 'https://picsum.photos/seed/museum-art-1/800/600',
    phone: '+34 963 87 03 00',
    tags: ['gallery', 'quiet', 'classical'],
    why: 'Visitors praise the collection quality and calm gallery experience.',
    score: 0.91,
    pricing: 'free',
    signals: {
      sentiment_score: 0.9,
      experience_tags: ['gallery', 'quiet', 'classical'],
      crowd_level: 'low',
      accessibility_mentions: ['elevator'],
      pricing_mentions: 'free',
      red_flags: [],
    },
    sources: { google: 5, tripadvisor: 5, yelp: 2 },
    distanceM: 0,
  },
  {
    id: 'm3',
    name: 'Archaeology Centre',
    address: 'Placa de l Almoina, Valencia',
    lat: 39.475,
    lng: -0.3753,
    rating: 4.4,
    totalRatings: 1590,
    photoUrl: 'https://picsum.photos/seed/museum-arch-1/800/600',
    phone: '+34 962 08 41 73',
    tags: ['archaeology', 'history', 'guided tours'],
    why: 'Praised for historical depth and clear guided narratives.',
    score: 0.87,
    pricing: 'paid',
    signals: {
      sentiment_score: 0.86,
      experience_tags: ['archaeology', 'history', 'guided tours'],
      crowd_level: 'medium',
      accessibility_mentions: ['ramps'],
      pricing_mentions: 'paid',
      red_flags: ['limited space in peak hours'],
    },
    sources: { google: 4, tripadvisor: 4, yelp: 2 },
    distanceM: 0,
  },
  {
    id: 'm4',
    name: 'Contemporary Arts Hub',
    address: 'Carrer del Museu 2, Valencia',
    lat: 39.4741,
    lng: -0.3812,
    rating: 4.3,
    totalRatings: 2105,
    photoUrl: 'https://picsum.photos/seed/museum-contemporary-1/800/600',
    phone: '+34 963 15 00 00',
    tags: ['contemporary', 'creative', 'events'],
    why: 'Strong sentiment around rotating exhibitions and modern curation.',
    score: 0.85,
    pricing: 'paid',
    signals: {
      sentiment_score: 0.84,
      experience_tags: ['contemporary', 'creative', 'events'],
      crowd_level: 'medium',
      accessibility_mentions: ['wheelchair access'],
      pricing_mentions: 'paid',
      red_flags: [],
    },
    sources: { google: 5, tripadvisor: 3, yelp: 3 },
    distanceM: 0,
  },
  {
    id: 'm5',
    name: 'City History Museum',
    address: 'Placa de l Arquebisbe 3, Valencia',
    lat: 39.4746,
    lng: -0.376,
    rating: 4.2,
    totalRatings: 1320,
    photoUrl: 'https://picsum.photos/seed/museum-history-1/800/600',
    phone: '+34 962 08 41 26',
    tags: ['history', 'educational', 'guided tours'],
    why: 'Good ratings and consistent feedback on educational value.',
    score: 0.82,
    pricing: 'free',
    signals: {
      sentiment_score: 0.8,
      experience_tags: ['history', 'educational', 'guided tours'],
      crowd_level: 'low',
      accessibility_mentions: [],
      pricing_mentions: 'free',
      red_flags: [],
    },
    sources: { google: 4, tripadvisor: 4, yelp: 1 },
    distanceM: 0,
  },
];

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

function scoreMuseum(m: Museum, input: RecommendMuseumsInput): number {
  const typeBoost = m.tags.some((tag) => tag.toLowerCase().includes(input.museumType.toLowerCase())) ? 0.15 : 0;
  const sentiment = m.signals.sentiment_score * 0.25;
  const rating = (m.rating / 5) * 0.25;
  const volume = Math.log10(m.totalRatings + 1) / 4.0;
  const pricing = m.pricing === input.pricing ? 0.2 : 0;
  return rating + sentiment + volume + typeBoost + pricing;
}

export async function recommendMuseums(input: RecommendMuseumsInput): Promise<{ top: Museum[] }> {
  const latency = 700 + Math.floor(Math.random() * 500);
  await new Promise<void>((resolve) => setTimeout(resolve, latency));

  const sorted = [...MUSEUMS]
    .map((m) => ({
      museum: {
        ...m,
        distanceM: estimateDistanceMeters(input.lat, input.lng, m.lat, m.lng),
      },
      score: scoreMuseum(m, input),
    }))
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      if (b.museum.rating !== a.museum.rating) return b.museum.rating - a.museum.rating;
      return b.museum.totalRatings - a.museum.totalRatings;
    })
    .map(({ museum, score }) => ({ ...museum, score }));

  return { top: sorted.slice(0, 5) };
}
