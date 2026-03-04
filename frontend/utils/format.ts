import { MuseumPricing } from '../types/museum';

export function formatRating(rating: number): string {
  return rating.toFixed(1);
}

export function formatReviews(count: number): string {
  if (count >= 1000) {
    return `${(count / 1000).toFixed(1)}k`;
  }
  return count.toString();
}

export function formatDistance(metres: number): string {
  if (metres <= 0) return '';
  if (metres < 1000) return `${Math.round(metres)}m`;
  return `${(metres / 1000).toFixed(1)}km`;
}

export function formatPricing(pricing: MuseumPricing): string {
  if (pricing === 'free') return 'Free';
  if (pricing === 'paid') return 'Paid';
  return 'Unknown';
}

export function sentimentLabel(score: number): string {
  if (score >= 0.85) return 'Loved by visitors';
  if (score >= 0.7) return 'Well reviewed';
  if (score >= 0.55) return 'Mostly positive';
  return 'Mixed feedback';
}
