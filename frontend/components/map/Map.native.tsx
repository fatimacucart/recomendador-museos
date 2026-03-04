import React, { useEffect, useRef } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import MapView, { Callout, Marker } from 'react-native-maps';
import { Museum } from '../../types/museum';
import { formatDistance } from '../../utils/format';

export interface MapProps {
  museums: Museum[];
  selectedId: string | null;
  onSelectMuseum: (id: string) => void;
}

function sentimentColor(score: number): string {
  if (score < 0.55) return '#D84315';
  if (score < 0.75) return '#F9A825';
  return '#2E7D32';
}

export default function Map({ museums, selectedId, onSelectMuseum }: MapProps) {
  const mapRef = useRef<MapView>(null);

  useEffect(() => {
    if (!selectedId || !mapRef.current) return;
    const museum = museums.find((m) => m.id === selectedId);
    if (!museum) return;
    mapRef.current.animateToRegion({ latitude: museum.lat, longitude: museum.lng, latitudeDelta: 0.012, longitudeDelta: 0.012 }, 400);
  }, [selectedId, museums]);

  const center = museums[0];

  return (
    <MapView
      ref={mapRef}
      style={StyleSheet.absoluteFill}
      showsUserLocation
      showsMyLocationButton
      initialRegion={{
        latitude: center?.lat ?? 39.4699,
        longitude: center?.lng ?? -0.3763,
        latitudeDelta: 0.06,
        longitudeDelta: 0.06,
      }}
    >
      {museums.map((m, index) => {
        const isSelected = selectedId === m.id;
        const distance = formatDistance(m.distanceM);
        const size = isSelected ? 52 : 44;
        const ringColor = sentimentColor(m.signals.sentiment_score);

        return (
          <Marker key={m.id} coordinate={{ latitude: m.lat, longitude: m.lng }} onPress={() => onSelectMuseum(m.id)}>
            <View style={styles.markerContainer}>
              <View style={[styles.markerRing, { width: size, height: size, borderRadius: size / 2, backgroundColor: ringColor }]}>
                <Image
                  source={{ uri: m.photoUrl }}
                  style={{
                    width: size - 8,
                    height: size - 8,
                    borderRadius: (size - 8) / 2,
                    borderWidth: 2,
                    borderColor: 'rgba(255,255,255,0.9)',
                  }}
                />
              </View>
              <View style={[styles.ratingBadge, { backgroundColor: ringColor }]}>
                <Text style={styles.ratingBadgeText}>{m.rating.toFixed(1)}</Text>
              </View>
            </View>
            <Callout tooltip>
              <View style={styles.callout}>
                <Text style={styles.calloutName} numberOfLines={1}>{index + 1}. {m.name}</Text>
                <Text style={styles.calloutMeta}>★ {m.rating.toFixed(1)}{distance ? ` · ${distance}` : ''}</Text>
                <Text style={styles.calloutAddress} numberOfLines={2}>{m.address}</Text>
                <Text style={styles.calloutDescription} numberOfLines={2}>{m.why}</Text>
              </View>
            </Callout>
          </Marker>
        );
      })}
    </MapView>
  );
}

const styles = StyleSheet.create({
  markerContainer: { alignItems: 'center' },
  markerRing: {
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 5,
  },
  ratingBadge: {
    position: 'absolute',
    bottom: -4,
    right: -6,
    borderRadius: 8,
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  ratingBadgeText: { fontSize: 9, fontWeight: '800', color: '#FFFFFF' },
  callout: { backgroundColor: '#FFFFFF', borderRadius: 12, padding: 10, minWidth: 160, maxWidth: 220 },
  calloutName: { fontSize: 14, fontWeight: '700', color: '#1C1C1E', marginBottom: 2 },
  calloutMeta: { fontSize: 12, color: '#636366' },
  calloutAddress: { marginTop: 2, fontSize: 11, color: '#3A3A3C' },
  calloutDescription: { marginTop: 3, fontSize: 11, color: '#636366' },
});
