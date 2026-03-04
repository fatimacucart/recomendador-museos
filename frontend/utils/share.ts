import { Alert, Platform, Share } from 'react-native';
import { Museum } from '../types/museum';
import { formatRating, formatReviews } from './format';

export async function shareRestaurant(museum: Museum) {
  const message = [
    `Museum: ${museum.name}`,
    museum.why,
    museum.address,
    `Rating: ${formatRating(museum.rating)} (${formatReviews(museum.totalRatings)} ratings)`,
  ].join('\n');

  try {
    if (Platform.OS === 'web') {
      if (typeof navigator !== 'undefined' && navigator.share) {
        await navigator.share({ title: museum.name, text: message });
        return;
      }
      if (typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(message);
        Alert.alert('Copied', 'Recommendation copied to clipboard.');
        return;
      }
      Alert.alert('Share unavailable', message);
      return;
    }

    await Share.share({ title: museum.name, message });
  } catch {
    Alert.alert('Could not share', 'Please try again.');
  }
}
