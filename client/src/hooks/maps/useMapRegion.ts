import { useEffect, useMemo, useState } from 'react';
import * as Location from 'expo-location';

import type { Region } from 'react-native-maps';

import { getPreferredMapItem } from '@/utils/maps/getPreferredMapItem';

import type { MapDisplayItem } from '@/types/map';

export function useMapRegion(items: MapDisplayItem[]) {
  const [currentDelta, setCurrentDelta] = useState(4);
  const [currentRegion, setCurrentRegion] =
    useState<Region | null>(null);

  // Where you are. Asks once if location was never asked for; a quick
  // last-known fix first, then a fresh one (last-known is often empty on iOS).
  const [here, setHere] = useState<{ latitude: number; longitude: number } | null>(null);
  useEffect(() => {
    let live = true;
    (async () => {
      let { status, canAskAgain } = await Location.getForegroundPermissionsAsync();
      if (status !== 'granted' && canAskAgain) {
        ({ status } = await Location.requestForegroundPermissionsAsync());
      }
      if (status !== 'granted') return;
      const last = await Location.getLastKnownPositionAsync({ maxAge: 60 * 60 * 1000 }).catch(() => null);
      if (live && last) setHere({ latitude: last.coords.latitude, longitude: last.coords.longitude });
      const now = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      if (live) setHere({ latitude: now.coords.latitude, longitude: now.coords.longitude });
    })().catch(() => {});
    return () => { live = false; };
  }, []);

  const initialRegion = useMemo(() => {
    // Open where you are (Phillip, Dec 9); without location, on your memories.
    if (here) return { ...here, latitudeDelta: 0.3, longitudeDelta: 0.3 };

    const preferredItem = getPreferredMapItem(items);

    if (!preferredItem) {
      return { latitude: 25, longitude: 0, latitudeDelta: 120, longitudeDelta: 120 };
    }

    return {
      latitude: preferredItem.latitude,
      longitude: preferredItem.longitude,
      latitudeDelta: 4,
      longitudeDelta: 4,
    };
  }, [items, here]);

  const hasItems = items.length > 0;

  function handleRegionChangeComplete(region: Region) {
    setCurrentRegion(region);
    setCurrentDelta(region.latitudeDelta);
  }

  return {
    currentDelta,
    setCurrentDelta,
    currentRegion,
    initialRegion,
    hasItems,
    hasHere: here !== null,
    here,
    handleRegionChangeComplete,
  };
}