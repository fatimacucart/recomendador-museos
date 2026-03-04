import { router } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import { SafeAreaView, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import MuseumCard from '../../components/MuseumCard';
import MuseumLoadingOverlay from '../../components/MuseumLoadingOverlay';
import PrimaryButton from '../../components/PrimaryButton';
import { useFlowState } from '../../hooks/useFlowState';
import { getFallbackLocation, recommendMuseums } from '../../services/api';
import { Museum } from '../../types/museum';

type Status = 'loading' | 'success' | 'error';

export default function ResultsScreen() {
  const { museumType, pricing, location, results, setResults } = useFlowState();
  const [status, setStatus] = useState<Status>(results?.length ? 'success' : 'loading');
  const [items, setItems] = useState<Museum[]>(results ?? []);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    async function load() {
      if (!museumType || !pricing) {
        router.replace('/(flow)/category');
        return;
      }

      try {
        setStatus('loading');
        setErrorMsg('');
        const coords = location ?? getFallbackLocation();
        const response = await recommendMuseums({ museumType, pricing, lat: coords.lat, lng: coords.lng });
        setItems(response.top);
        setResults(response.top);
        setStatus('success');
      } catch (error) {
        setErrorMsg(error instanceof Error ? error.message : 'Could not load recommendations.');
        setStatus('error');
      }
    }

    if (!results || results.length === 0) {
      void load();
    }
  }, [museumType, pricing, location, results, setResults]);

  const caption = useMemo(() => 'Ranked using ratings, number of reviews, sentiment signals, and preference match.', []);

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        <View style={styles.navBar}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Text style={styles.backText}>‹ Back</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.header}>
          <Text style={styles.title}>Top 5 Museums</Text>
          <Text style={styles.caption}>{caption}</Text>
        </View>

        {status === 'error' && (
          <View style={styles.errorBox}>
            <Text style={styles.errorTitle}>Unable to get recommendations</Text>
            <Text style={styles.errorText}>{errorMsg}</Text>
            <PrimaryButton label="Try again" onPress={() => router.replace('/(flow)/details')} />
          </View>
        )}

        {status !== 'error' && (
          <ScrollView contentContainerStyle={styles.list} showsVerticalScrollIndicator={false}>
            {items.map((museum, idx) => (
              <MuseumCard key={museum.id} museum={museum} index={idx} onPress={() => router.push({ pathname: '/(flow)/results-map', params: { selectedId: museum.id } })} />
            ))}
            {items.length > 0 && (
              <View style={styles.mapBtnWrap}>
                <PrimaryButton label="Open Map View" onPress={() => router.push('/(flow)/results-map')} />
              </View>
            )}
          </ScrollView>
        )}
      </View>

      {status === 'loading' && <MuseumLoadingOverlay museumType={museumType} />}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F7F8FA' },
  container: { flex: 1, maxWidth: 700, width: '100%', alignSelf: 'center' },
  navBar: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 4 },
  backButton: { paddingVertical: 8, paddingHorizontal: 4, alignSelf: 'flex-start' },
  backText: { fontSize: 17, color: '#FF6B35', fontWeight: '600' },
  header: { paddingHorizontal: 20, paddingTop: 4, paddingBottom: 10 },
  title: { fontSize: 28, fontWeight: '800', color: '#1C1C1E', marginBottom: 6 },
  caption: { fontSize: 13, color: '#636366', lineHeight: 18 },
  list: { paddingHorizontal: 16, paddingBottom: 24 },
  errorBox: { margin: 16, padding: 16, borderRadius: 14, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E5E5EA', gap: 10 },
  errorTitle: { fontSize: 18, fontWeight: '700', color: '#1C1C1E' },
  errorText: { fontSize: 14, color: '#636366' },
  mapBtnWrap: { marginTop: 4 },
});
