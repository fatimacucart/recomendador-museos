import { router } from 'expo-router';
import React from 'react';
import { SafeAreaView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Animated, { FadeInUp } from 'react-native-reanimated';
import { useFlowState } from '../../hooks/useFlowState';

const PRICING = [
  { value: 'free' as const, label: 'Free', description: 'No entry fee or free access slots' },
  { value: 'paid' as const, label: 'Paid', description: 'Ticketed museums and exhibitions' },
];

export default function PriceScreen() {
  const { setPricing } = useFlowState();

  function handleSelect(value: 'free' | 'paid') {
    setPricing(value);
    router.push('/(flow)/details');
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        <View style={styles.navBar}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Text style={styles.backText}>‹ Back</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.header}>
          <Text style={styles.step}>Step 2 of 3</Text>
          <Text style={styles.title}>Pricing preference</Text>
          <Text style={styles.subtitle}>Choose whether you prefer free or paid museums</Text>
        </View>

        <Animated.View entering={FadeInUp.duration(400).delay(100).springify().damping(16)} style={styles.segmentWrapper}>
          <View style={styles.segment}>
            {PRICING.map((item, index) => (
              <TouchableOpacity key={item.value} onPress={() => handleSelect(item.value)} style={[styles.segmentItem, index === 0 && styles.segmentItemBorder]} activeOpacity={0.7}>
                <Text style={styles.segmentLabel}>{item.label}</Text>
                <Text style={styles.segmentDesc}>{item.description}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </Animated.View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F7F8FA' },
  container: { flex: 1, maxWidth: 560, width: '100%', alignSelf: 'center' },
  navBar: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 4 },
  backButton: { paddingVertical: 8, paddingHorizontal: 4 },
  backText: { fontSize: 17, color: '#FF6B35', fontWeight: '600' },
  header: { paddingHorizontal: 24, paddingTop: 8, paddingBottom: 32 },
  step: { fontSize: 12, fontWeight: '600', color: '#FF6B35', letterSpacing: 1, textTransform: 'uppercase', marginBottom: 6 },
  title: { fontSize: 28, fontWeight: '800', color: '#1C1C1E', marginBottom: 6 },
  subtitle: { fontSize: 15, color: '#636366', lineHeight: 22 },
  segmentWrapper: { paddingHorizontal: 24 },
  segment: {
    flexDirection: 'row',
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: '#E5E5EA',
    backgroundColor: '#FFFFFF',
  },
  segmentItem: { flex: 1, paddingVertical: 28, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFFFFF' },
  segmentItemBorder: { borderRightWidth: 1, borderRightColor: '#E5E5EA' },
  segmentLabel: { fontSize: 24, fontWeight: '700', color: '#1C1C1E', marginBottom: 6 },
  segmentDesc: { fontSize: 12, color: '#AEAEB2', fontWeight: '500', textAlign: 'center', paddingHorizontal: 10 },
});
