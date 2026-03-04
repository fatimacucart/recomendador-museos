import React from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { Museum } from '../types/museum';
import { formatPricing, formatRating, formatReviews, sentimentLabel } from '../utils/format';

interface Props {
  museum: Museum;
  index: number;
  onPress: () => void;
  selected?: boolean;
}

export default function MuseumCard({ museum, index, onPress, selected = false }: Props) {
  const sentiment = sentimentLabel(museum.signals.sentiment_score);
  const redFlags = museum.signals.red_flags.slice(0, 2);

  return (
    <View
      style={[styles.card, selected && styles.cardSelected]}
      // @ts-ignore web only
      onClick={Platform.OS === 'web' ? onPress : undefined}
      onStartShouldSetResponder={Platform.OS !== 'web' ? () => true : undefined}
      onResponderRelease={Platform.OS !== 'web' ? onPress : undefined}
      accessibilityRole="button"
      accessibilityLabel={`${museum.name}, rated ${formatRating(museum.rating)} out of 5`}
      accessibilityState={{ selected }}
    >
      <View style={[styles.rankBadge, selected && styles.rankBadgeSelected]}>
        <Text style={styles.rankText}>{index + 1}</Text>
      </View>

      <View style={styles.body}>
        <View style={styles.topRow}>
          <Text style={styles.name} numberOfLines={1}>{museum.name}</Text>
          <Text style={styles.priceBadge}>{formatPricing(museum.pricing)}</Text>
        </View>

        <View style={styles.metaRow}>
          <Text style={styles.star}>★</Text>
          <Text style={styles.rating}>{formatRating(museum.rating)}</Text>
          <Text style={styles.reviews}> ({formatReviews(museum.totalRatings)} ratings)</Text>
        </View>

        {museum.tags.length > 0 && (
          <View style={styles.tagsRow}>
            {museum.tags.slice(0, 4).map((tag, i) => (
              <View key={i} style={styles.tagPill}>
                <Text style={styles.tagText}>{tag}</Text>
              </View>
            ))}
          </View>
        )}

        <Text style={styles.why} numberOfLines={2}>{museum.why}</Text>

        <View style={styles.trustRow}>
          <Text style={styles.trustText}>Sources: G {museum.sources.google} · T {museum.sources.tripadvisor} · Y {museum.sources.yelp}</Text>
          <Text style={styles.sentiment}>{sentiment}</Text>
        </View>

        {redFlags.length > 0 && <Text style={styles.flags}>Note: {redFlags.join(' · ')}</Text>}
      </View>

      <Text style={[styles.chevron, selected && styles.chevronSelected]}>›</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.07,
    shadowRadius: 8,
    elevation: 2,
    borderWidth: 2,
    borderColor: 'transparent',
    cursor: 'pointer' as any,
  },
  cardSelected: { borderColor: '#FF6B35', backgroundColor: '#FFFAF7' },
  rankBadge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#FF6B35',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
    marginTop: 2,
  },
  rankBadgeSelected: { elevation: 4 },
  rankText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
  body: { flex: 1, marginRight: 8 },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 3 },
  name: { fontSize: 16, fontWeight: '700', color: '#1C1C1E', flex: 1, marginRight: 8 },
  priceBadge: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FF6B35',
    backgroundColor: '#FFF5F0',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
    overflow: 'hidden',
  },
  metaRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 6 },
  star: { fontSize: 13, color: '#FFCC00' },
  rating: { fontSize: 13, fontWeight: '600', color: '#1C1C1E', marginLeft: 3 },
  reviews: { fontSize: 13, color: '#8E8E93' },
  tagsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 4, marginBottom: 6 },
  tagPill: { backgroundColor: '#FFF5F0', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3 },
  tagText: { fontSize: 11, color: '#FF6B35', fontWeight: '500' },
  why: { fontSize: 12, color: '#636366', lineHeight: 18, marginBottom: 6 },
  trustRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  trustText: { fontSize: 11, color: '#8E8E93', flex: 1 },
  sentiment: { fontSize: 11, color: '#2E7D32', fontWeight: '700' },
  flags: { marginTop: 4, fontSize: 11, color: '#8E8E93' },
  chevron: { fontSize: 22, color: '#C7C7CC', fontWeight: '300', marginTop: 4 },
  chevronSelected: { color: '#FF6B35' },
});
