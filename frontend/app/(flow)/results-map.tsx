import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import { SafeAreaView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Map from '../../components/map/Map';
import BottomSheet from '../../components/sheet/BottomSheet';
import { BottomSheetRef } from '../../components/sheet/types';
import MuseumCard from '../../components/MuseumCard';
import MuseumLoadingOverlay from '../../components/MuseumLoadingOverlay';
import { useFlowState } from '../../hooks/useFlowState';
import { getFallbackLocation, recommendMuseums } from '../../services/api';
import { Museum } from '../../types/museum';

const CARD_HEIGHT = 188;
type Status = 'loading' | 'success' | 'error';

export default function ResultsMapScreen() {
  const { selectedId: selectedFromRoute } = useLocalSearchParams<{ selectedId?: string }>();
  const { museumType, pricing, location, results, setResults } = useFlowState();

  const [status, setStatus] = useState<Status>(results?.length ? 'success' : 'loading');
  const [museums, setMuseums] = useState<Museum[]>(results ?? []);
  const [selectedId, setSelectedId] = useState<string | null>(selectedFromRoute ?? null);
  const [errorMsg, setErrorMsg] = useState('');

  const sheetRef = useRef<BottomSheetRef>(null);

  useEffect(() => {
    if (!selectedFromRoute) return;
    setSelectedId(selectedFromRoute);
  }, [selectedFromRoute]);

  useEffect(() => {
    async function load() {
      if (!museumType || !pricing) {
        router.replace('/(flow)/category');
        return;
      }
      try {
        setStatus('loading');
        const coords = location ?? getFallbackLocation();
        const response = await recommendMuseums({ museumType, pricing, lat: coords.lat, lng: coords.lng });
        setMuseums(response.top);
        setResults(response.top);
        setStatus('success');
      } catch (error) {
        setErrorMsg(error instanceof Error ? error.message : 'Could not load map results.');
        setStatus('error');
      }
    }

    if (!results || results.length === 0) {
      void load();
    }
  }, [museumType, pricing, location, results, setResults]);

  useEffect(() => {
    if (!selectedId || museums.length === 0) return;
    const index = museums.findIndex((m) => m.id === selectedId);
    if (index >= 0) {
      sheetRef.current?.snapToIndex(1);
      sheetRef.current?.scrollToIndex(index, CARD_HEIGHT);
    }
  }, [selectedId, museums]);

  function handleMarkerSelect(id: string) {
    setSelectedId(id);
    const index = museums.findIndex((m) => m.id === id);
    if (index >= 0) {
      sheetRef.current?.snapToIndex(1);
      sheetRef.current?.scrollToIndex(index, CARD_HEIGHT);
    }
  }

  function handleCardSelect(id: string) {
    setSelectedId(id);
  }

  const sheetHeader = (
    <View style={styles.sheetHeader}>
      <Text style={styles.sheetTitle}>Top 5 Museums</Text>
      <Text style={styles.sheetCaption}>Ratings + review signals + preference fit</Text>
    </View>
  );

  return (
    <View style={StyleSheet.absoluteFill}>
      {status === 'success' && museums.length > 0 ? (
        <Map museums={museums} selectedId={selectedId} onSelectMuseum={handleMarkerSelect} />
      ) : (
        <View style={styles.mapPlaceholder} />
      )}

      <SafeAreaView style={styles.topSafe} pointerEvents="box-none">
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <Text style={styles.backText}>‹ Back</Text>
        </TouchableOpacity>
      </SafeAreaView>

      {status === 'success' && (
        <BottomSheet ref={sheetRef} snapPoints={['15%', '50%', '92%']} initialSnapIndex={1} header={sheetHeader}>
          {museums.map((museum, index) => (
            <MuseumCard key={museum.id} museum={museum} index={index} selected={selectedId === museum.id} onPress={() => handleCardSelect(museum.id)} />
          ))}
        </BottomSheet>
      )}

      {status === 'loading' && <MuseumLoadingOverlay museumType={museumType} />}

      {status === 'error' && (
        <View style={styles.errorPanel}>
          <Text style={styles.errorTitle}>Could not load map recommendations</Text>
          <Text style={styles.errorText}>{errorMsg}</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  mapPlaceholder: { ...StyleSheet.absoluteFillObject, backgroundColor: '#E5E5EA' },
  topSafe: { position: 'absolute', top: 0, left: 0, right: 0, zIndex: 10 },
  backButton: { margin: 16, paddingVertical: 8, paddingHorizontal: 14, backgroundColor: '#FFFFFF', borderRadius: 20, alignSelf: 'flex-start' },
  backText: { fontSize: 16, color: '#FF6B35', fontWeight: '700' },
  sheetHeader: { paddingTop: 4, paddingBottom: 4 },
  sheetTitle: { fontSize: 20, fontWeight: '800', color: '#1C1C1E' },
  sheetCaption: { marginTop: 4, fontSize: 12, color: '#636366' },
  errorPanel: {
    position: 'absolute',
    bottom: 24,
    left: 20,
    right: 20,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    padding: 14,
    borderWidth: 1,
    borderColor: '#E5E5EA',
  },
  errorTitle: { fontSize: 15, fontWeight: '700', color: '#1C1C1E' },
  errorText: { marginTop: 4, fontSize: 13, color: '#636366' },
});
