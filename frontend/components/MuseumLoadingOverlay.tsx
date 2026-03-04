import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';

const MUSEUM_EMOJIS: Record<string, string[]> = {
  science: ['🔬', '🧪', '🧬', '🚀', '🪐', '⚛️'],
  art: ['🎨', '🖌️', '🖼️', '🏛️'],
  history: ['🏺', '📜', '🗿', '🏰'],
  archaeology: ['🏺', '⛏️', '🦴', '🗿'],
  contemporary: ['🎭', '✨', '🖼️', '🧠'],
  other: ['🏛️', '🎫', '🗺️'],
};

function getEmojis(museumType: string | null): string[] {
  if (!museumType) return MUSEUM_EMOJIS.other;
  return MUSEUM_EMOJIS[museumType] ?? MUSEUM_EMOJIS.other;
}

export default function MuseumLoadingOverlay({ museumType }: { museumType: string | null }) {
  const emojis = getEmojis(museumType);
  const values = useRef(emojis.map(() => new Animated.Value(0))).current;

  useEffect(() => {
    const loops = values.map((value, idx) => {
      const delay = idx * 160;
      return Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(value, { toValue: 1, duration: 700, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
          Animated.timing(value, { toValue: 0, duration: 700, easing: Easing.in(Easing.cubic), useNativeDriver: true }),
          Animated.delay(150),
        ]),
      );
    });

    loops.forEach((loop) => loop.start());
    return () => loops.forEach((loop) => loop.stop());
  }, [values]);

  return (
    <View style={styles.container}>
      <View style={styles.panel}>
        <Text style={styles.title}>Curating your museum route</Text>
        <Text style={styles.subtitle}>Ranking by ratings, review signals, and preference fit</Text>
        <View style={styles.emojiRow}>
          {emojis.map((emoji, i) => (
            <Animated.Text
              key={`${emoji}-${i}`}
              style={[
                styles.emoji,
                {
                  opacity: values[i].interpolate({ inputRange: [0, 1], outputRange: [0.35, 1] }),
                  transform: [
                    { translateY: values[i].interpolate({ inputRange: [0, 1], outputRange: [6, -10] }) },
                    { scale: values[i].interpolate({ inputRange: [0, 1], outputRange: [0.92, 1.12] }) },
                  ],
                },
              ]}
            >
              {emoji}
            </Animated.Text>
          ))}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 20,
    backgroundColor: 'rgba(247,248,250,0.92)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  panel: {
    width: '100%',
    maxWidth: 420,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    paddingVertical: 24,
    paddingHorizontal: 20,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 14,
    elevation: 6,
  },
  title: { fontSize: 18, fontWeight: '800', color: '#1C1C1E', textAlign: 'center' },
  subtitle: { marginTop: 8, fontSize: 13, color: '#636366', textAlign: 'center', lineHeight: 18 },
  emojiRow: { marginTop: 18, flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 10 },
  emoji: { fontSize: 30 },
});
