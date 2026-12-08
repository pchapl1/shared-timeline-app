import { useCallback, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type MapStyle = 'dark' | 'light' | 'satellite';
export type PinStyle = 'photos' | 'dots' | 'glow';
export type MapPrefs = { style: MapStyle; pins: PinStyle };

const KEY = 'map-prefs';
const DEFAULTS: MapPrefs = { style: 'dark', pins: 'photos' };

/** The map's look and pin style, remembered on this phone. */
export function useMapPrefs() {
  const [prefs, setPrefs] = useState<MapPrefs>(DEFAULTS);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((raw) => raw && setPrefs({ ...DEFAULTS, ...JSON.parse(raw) }))
      .catch(() => {});
  }, []);

  const update = useCallback((patch: Partial<MapPrefs>) => {
    setPrefs((current) => {
      const next = { ...current, ...patch };
      AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
  }, []);

  return [prefs, update] as const;
}
