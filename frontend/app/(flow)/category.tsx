import { router } from 'expo-router';
import React from 'react';
import { SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native';
import ChoiceCard from '../../components/ChoiceCard';
import { useFlowState } from '../../hooks/useFlowState';

const MUSEUM_TYPES = [
  { id: 'art', label: 'Art', emoji: '🎨' },
  { id: 'science', label: 'Science', emoji: '🔬' },
  { id: 'history', label: 'History', emoji: '📜' },
  { id: 'archaeology', label: 'Archaeology', emoji: '🏺' },
  { id: 'contemporary', label: 'Contemporary', emoji: '🎭' },
  { id: 'other', label: 'Other', emoji: '🏛️' },
];

export default function CategoryScreen() {
  const { setMuseumType } = useFlowState();

  function handleSelect(id: string) {
    setMuseumType(id);
    router.push('/(flow)/price');
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.step}>Step 1 of 3</Text>
          <Text style={styles.title}>Pick museum type</Text>
          <Text style={styles.subtitle}>We will tune recommendations to your preferred domain</Text>
        </View>
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          <View style={styles.grid}>
            {MUSEUM_TYPES.map((item, i) => (
              <ChoiceCard key={item.id} emoji={item.emoji} label={item.label} selected={false} onPress={() => handleSelect(item.id)} index={i} />
            ))}
          </View>
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F7F8FA' },
  container: { flex: 1, maxWidth: 560, width: '100%', alignSelf: 'center' },
  header: { paddingHorizontal: 24, paddingTop: 28, paddingBottom: 12 },
  step: { fontSize: 12, fontWeight: '600', color: '#FF6B35', letterSpacing: 1, textTransform: 'uppercase', marginBottom: 6 },
  title: { fontSize: 28, fontWeight: '800', color: '#1C1C1E', marginBottom: 6 },
  subtitle: { fontSize: 15, color: '#636366', lineHeight: 22 },
  scrollContent: { paddingBottom: 16 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 12, paddingTop: 8 },
});
