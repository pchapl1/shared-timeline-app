import { Linking } from 'react-native';

import type { Point } from './itinerary';

// Opens Apple Maps with directions to a place.
export function openDirections(point: Point, name: string, mode: 'walk' | 'drive' = 'walk') {
  const params = new URLSearchParams({
    daddr: `${point.latitude},${point.longitude}`,
    q: name,
    dirflg: mode === 'walk' ? 'w' : 'd',
  });
  return Linking.openURL(`https://maps.apple.com/?${params.toString()}`);
}

export function openAddress(address: string) {
  return Linking.openURL(`https://maps.apple.com/?daddr=${encodeURIComponent(address)}`);
}
