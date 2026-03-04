import L from 'leaflet';
import React, { useEffect, useMemo, useState } from 'react';
import { CircleMarker, MapContainer, Marker, Popup, TileLayer, useMap } from 'react-leaflet';
import { StyleSheet, View } from 'react-native';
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

function createPhotoIcon(photoUrl: string, selected: boolean, color: string, rating?: number): L.DivIcon {
  const size = selected ? 56 : 44;
  const imgSize = size - 8;
  const ratingBadge = rating != null
    ? `<div style="position:absolute;bottom:-4px;right:-6px;background:${color};border-radius:8px;padding:1px 5px;border:1.5px solid white;font-size:9px;font-weight:800;color:white;line-height:14px;">${rating.toFixed(1)}</div>`
    : '';

  return L.divIcon({
    className: '',
    iconSize: [size + 12, size + 8],
    iconAnchor: [(size + 12) / 2, (size + 8) / 2],
    popupAnchor: [0, -(size / 2 + 4)],
    html: `<div style="position:relative;width:${size}px;height:${size}px;border-radius:50%;background:${color};display:flex;align-items:center;justify-content:center;box-shadow:0 2px 8px rgba(0,0,0,0.25);"><div style="width:${imgSize}px;height:${imgSize}px;border-radius:50%;background-image:url('${photoUrl}');background-size:cover;background-position:center;border:2px solid rgba(255,255,255,0.9);"></div>${ratingBadge}</div>`,
  });
}

function useUserLocation(): [number, number] | null {
  const [pos, setPos] = useState<[number, number] | null>(null);

  useEffect(() => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) return;
    const watchId = navigator.geolocation.watchPosition(
      (p) => setPos([p.coords.latitude, p.coords.longitude]),
      () => {},
      { enableHighAccuracy: true, maximumAge: 30000 },
    );
    return () => navigator.geolocation.clearWatch(watchId);
  }, []);

  return pos;
}

function MapController({ museums, selectedId }: { museums: Museum[]; selectedId: string | null }) {
  const map = useMap();

  useEffect(() => {
    if (!selectedId) return;
    const museum = museums.find((m) => m.id === selectedId);
    if (!museum) return;
    map.setView([museum.lat, museum.lng], 15, { animate: true });
  }, [selectedId, museums, map]);

  return null;
}

export default function Map({ museums, selectedId, onSelectMuseum }: MapProps) {
  const userLocation = useUserLocation();

  useEffect(() => {
    const cssId = 'leaflet-cdn-css';
    if (document.getElementById(cssId)) return;
    const link = document.createElement('link');
    link.id = cssId;
    link.rel = 'stylesheet';
    link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
    document.head.appendChild(link);
  }, []);

  const icons = useMemo(() => museums.map((m) => createPhotoIcon(m.photoUrl, selectedId === m.id, sentimentColor(m.signals.sentiment_score), m.rating)), [museums, selectedId]);

  const center = museums[0];

  return (
    <View style={styles.container}>
      <MapContainer center={[center?.lat ?? 39.4699, center?.lng ?? -0.3763]} zoom={13} style={{ width: '100%', height: '100%' }} zoomControl>
        <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
        <MapController museums={museums} selectedId={selectedId} />
        {userLocation && <CircleMarker center={userLocation} radius={8} pathOptions={{ color: '#FFFFFF', weight: 3, fillColor: '#4A90D9', fillOpacity: 1 }} />}
        {museums.map((m, i) => {
          const distance = formatDistance(m.distanceM);
          return (
            <Marker key={m.id} position={[m.lat, m.lng]} icon={icons[i]} eventHandlers={{ click: () => onSelectMuseum(m.id) }}>
              <Popup>
                <strong>{i + 1}. {m.name}</strong>
                <br />
                <span style={{ color: '#FFCC00' }}>★</span> {m.rating.toFixed(1)}
                {distance ? ` · ${distance}` : ''}
                <br />
                <span style={{ color: '#3A3A3C', fontSize: '12px' }}>{m.address}</span>
                <br />
                <em style={{ color: '#636366', fontSize: '12px' }}>{m.why}</em>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { ...StyleSheet.absoluteFillObject },
});
