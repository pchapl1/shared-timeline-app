import { useEffect, useMemo, useState } from 'react';
import * as Location from 'expo-location';

import type { Region } from 'react-native-maps';

import { getPreferredMapItem } from '@/utils/maps/getPreferredMapItem';

import type { MapDisplayItem } from '@/types/map';

export function useMapRegion(items: MapDisplayItem[]) {
  const [currentDelta, setCurrentDelta] = useState(4);
  const [currentRegion, setCurrentRegion] =
    useState<Region | null>(null);

  // Where you are, if you've already allowed location (never asks here).
  const [here, setHere] = useState<{ latitude: number; longitude: number } | null>(null);
  useEffect(() => {
    let live = true;
    (async () => {
      const { status } = await Location.getForegroundPermissionsAsync();
      if (status !== 'granted') return;
      const last = await Location.getLastKnownPositionAsync({ maxAge: 24 * 60 * 60 * 1000 });
      if (live && last) setHere({ latitude: last.coords.latitude, longitude: last.coords.longitude });
    })().catch(() => {});
    return () => { live = false; };
  }, []);

  const initialRegion = useMemo(() => {
    const preferredItem = getPreferredMapItem(items);

    if (!preferredItem) {
      // Nothing on the map yet: start where you are, else the whole world.
      return here
        ? { ...here, latitudeDelta: 0.6, longitudeDelta: 0.6 }
        : { latitude: 25, longitude: 0, latitudeDelta: 120, longitudeDelta: 120 };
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
    handleRegionChangeComplete,
  };
}