// "You're 3 km from Noma": when you open the app near a place on any of
// your Someday lists. Uses your location only if you've already allowed it,
// and never asks just for this. Dismissing hides that place for a week.

import { useCallback, useEffect, useState } from 'react';

import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';
import { Platform } from 'react-native';

import { distanceMeters } from '../../../modules/apple-places';
import { useSomeday } from '@/hooks/someday/useSomeday';
import { somedayPoint } from '@/utils/someday/somedayMeta';

import type { SomedayItem } from '@/types/someday';

const NEAR_METERS = 10000;
const HIDE_DAYS = 7;
const hideKey = (id: number) => `someday-nearby-hidden:${id}`;

type Here = { latitude: number; longitude: number };

export type NearbySomeday = { item: SomedayItem; meters: number };

// Lets the web preview pretend to be somewhere. Never set in the app.
const mockHere = (globalThis as { __HERE_MOCK__?: Here }).__HERE_MOCK__;

export function useNearbySomeday() {
  const { data: items = [] } = useSomeday();
  const [here, setHere] = useState<Here | null>(mockHere ?? null);
  const [hidden, setHidden] = useState<Set<number>>(new Set());
  const [nearby, setNearby] = useState<NearbySomeday | null>(null);

  useEffect(() => {
    if (mockHere || Platform.OS === 'web') return;
    let cancelled = false;
    (async () => {
      const { status } = await Location.getForegroundPermissionsAsync();
      if (status !== 'granted') return;
      const last = await Location.getLastKnownPositionAsync({ maxAge: 15 * 60 * 1000 });
      const position =
        last ?? (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }));
      if (!cancelled && position) {
        setHere({ latitude: position.coords.latitude, longitude: position.coords.longitude });
      }
    })().catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  const key = items.map((item) => `${item.id}:${item.done_at ? 1 : 0}`).join(',');

  useEffect(() => {
    if (!here) return;
    let cancelled = false;
    (async () => {
      const candidates = items
        .filter((item) => !item.done_at && !hidden.has(item.id))
        .map((item) => {
          const point = somedayPoint(item);
          return point ? { item, meters: distanceMeters(here, point) } : null;
        })
        .filter((entry): entry is NearbySomeday => !!entry && entry.meters <= NEAR_METERS)
        .sort((a, b) => a.meters - b.meters);

      for (const entry of candidates) {
        const until = Number(await AsyncStorage.getItem(hideKey(entry.item.id)));
        if (!until || until < Date.now()) {
          if (!cancelled) setNearby(entry);
          return;
        }
      }
      if (!cancelled) setNearby(null);
    })().catch(() => undefined);
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [here, key, hidden]);

  const dismiss = useCallback((id: number) => {
    void AsyncStorage.setItem(hideKey(id), String(Date.now() + HIDE_DAYS * 86400000));
    setHidden((current) => new Set(current).add(id));
  }, []);

  return { nearby, dismiss };
}
