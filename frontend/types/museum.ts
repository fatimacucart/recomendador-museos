export type MuseumPricing = 'free' | 'paid' | 'unknown';

export type MuseumSignals = {
  sentiment_score: number;
  experience_tags: string[];
  crowd_level: string;
  accessibility_mentions: string[];
  pricing_mentions: string | null;
  red_flags: string[];
};

export type MuseumSources = {
  google: number;
  tripadvisor: number;
  yelp: number;
};

export type Museum = {
  id: string;
  name: string;
  address: string;
  lat: number;
  lng: number;
  rating: number;
  totalRatings: number;
  photoUrl: string;
  phone: string;
  tags: string[];
  why: string;
  score: number;
  pricing: MuseumPricing;
  signals: MuseumSignals;
  sources: MuseumSources;
  distanceM: number;
};
