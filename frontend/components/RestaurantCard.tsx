import React from 'react';
import MuseumCard from './MuseumCard';
import { Restaurant } from '../types/restaurant';

interface Props {
  restaurant: Restaurant;
  index: number;
  onPress: () => void;
  selected?: boolean;
}

export default function RestaurantCard({ restaurant, index, onPress, selected }: Props) {
  return <MuseumCard museum={restaurant} index={index} onPress={onPress} selected={selected} />;
}
