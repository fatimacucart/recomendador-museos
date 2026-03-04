import { router } from 'expo-router';
import * as Location from 'expo-location';
import React, { useState } from 'react';
import { Alert, SafeAreaView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import PrimaryButton from '../../components/PrimaryButton';
import { useFlowState } from '../../hooks/useFlowState';
import { getFallbackLocation } from '../../services/api';

export default function DetailsScreen() {
  const { museumType, pricing, location, setLocation } = useFlowState();
  const [loadingLocation, setLoadingLocation] = useState(false);

  async function useMyLocation() {
    try {
      setLoadingLocation(true);
      const permission = await Location.requestForegroundPermissionsAsync();
      if (permission.status !== 'granted') {
        Alert.alert('Location permission needed', 'Please allow location access to rank nearby museums.');
        setLoadingLocation(false);
        return;
      }
      const current = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      setLocation({ lat: current.coords.latitude, lng: current.coords.longitude });
    } catch {
      const fallback = getFallbackLocation();
      setLocation(fallback);
      Alert.alert('Using fallback location', 'Could not detect location. Using Valencia center.');
    } finally {
      setLoadingLocation(false);
    }
  }

  function continueToResults() {
    if (!museumType || !pricing) {
      router.replace('/(flow)/category');
      return;
    }
    if (!location) {
      setLocation(getFallbackLocation());
    }
    router.push('/(flow)/results');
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
          <Text style={styles.step}>Step 3 of 3</Text>
          <Text style={styles.title}>Confirm filters</Text>
          <Text style={styles.subtitle}>You can update location before requesting Top 5 museums</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.item}>Museum type: <Text style={styles.value}>{museumType ?? '-'}</Text></Text>
          <Text style={styles.item}>Pricing: <Text style={styles.value}>{pricing ?? '-'}</Text></Text>
          <Text style={styles.item}>Location: <Text style={styles.value}>{location ? `${location.lat.toFixed(4)}, ${location.lng.toFixed(4)}` : 'not set'}</Text></Text>

          <TouchableOpacity style={styles.locationBtn} onPress={useMyLocation} disabled={loadingLocation}>
            <Text style={styles.locationBtnText}>{loadingLocation ? 'Detecting location...' : 'Use my location'}</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.cta}>
          <PrimaryButton label="Find Top 5 Museums" onPress={continueToResults} />
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F7F8FA' },
  container: { flex: 1, maxWidth: 560, width: '100%', alignSelf: 'center', paddingHorizontal: 24 },
  navBar: { paddingTop: 8, paddingBottom: 4 },
  backButton: { paddingVertical: 8, paddingHorizontal: 4, alignSelf: 'flex-start' },
  backText: { fontSize: 17, color: '#FF6B35', fontWeight: '600' },
  header: { paddingTop: 8, paddingBottom: 16 },
  step: { fontSize: 12, fontWeight: '600', color: '#FF6B35', letterSpacing: 1, textTransform: 'uppercase', marginBottom: 6 },
  title: { fontSize: 28, fontWeight: '800', color: '#1C1C1E', marginBottom: 6 },
  subtitle: { fontSize: 15, color: '#636366', lineHeight: 22 },
  card: { backgroundColor: '#FFFFFF', borderRadius: 16, padding: 18, borderWidth: 1, borderColor: '#E5E5EA' },
  item: { fontSize: 14, color: '#3A3A3C', marginBottom: 8 },
  value: { fontWeight: '700', color: '#1C1C1E' },
  locationBtn: {
    marginTop: 10,
    borderRadius: 10,
    backgroundColor: '#FFF5F0',
    borderWidth: 1,
    borderColor: '#FFB799',
    paddingVertical: 10,
    paddingHorizontal: 12,
    alignItems: 'center',
  },
  locationBtnText: { color: '#FF6B35', fontSize: 14, fontWeight: '700' },
  cta: { marginTop: 18 },
});
