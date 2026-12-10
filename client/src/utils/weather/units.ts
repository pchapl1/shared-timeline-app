// °F or °C. "Automatic" follows the iPhone's region (Settings > Appearance
// can override it). The server always sends °C.

import { useSyncExternalStore } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type TempPref = 'auto' | 'f' | 'c';

const KEY = 'tempUnit';
// Places that use Fahrenheit day to day.
const FAHRENHEIT_REGIONS = ['US', 'PR', 'GU', 'VI', 'AS', 'MP', 'UM', 'LR', 'BS', 'BZ', 'KY', 'PW', 'FM', 'MH'];

let pref: TempPref = 'auto';
const listeners = new Set<() => void>();

AsyncStorage.getItem(KEY)
  .then((saved) => {
    if (saved === 'f' || saved === 'c') {
      pref = saved;
      listeners.forEach((l) => l());
    }
  })
  .catch(() => {});

function phoneUsesFahrenheit() {
  try {
    const locale = Intl.DateTimeFormat().resolvedOptions().locale || '';
    const region = locale.split(/[-_]/).find((part, i) => i > 0 && /^[A-Z]{2}$/.test(part));
    return region ? FAHRENHEIT_REGIONS.includes(region) : false;
  } catch {
    return false;
  }
}

export function getTempPref() {
  return pref;
}

export function setTempPref(next: TempPref) {
  pref = next;
  AsyncStorage.setItem(KEY, next).catch(() => {});
  listeners.forEach((l) => l());
}

export function usesFahrenheit(p: TempPref = pref) {
  return p === 'f' || (p === 'auto' && phoneUsesFahrenheit());
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

export function useTempPref() {
  return useSyncExternalStore(subscribe, getTempPref, getTempPref);
}

// Returns a formatter: deg(22) -> "72°" (or "22°").
export function useDegrees() {
  const p = useTempPref();
  const f = usesFahrenheit(p);
  return (celsius: number) => `${Math.round(f ? celsius * 1.8 + 32 : celsius)}°`;
}

export function hourLabel(hour: number) {
  if (hour === 12) return 'noon';
  return `${hour % 12 || 12}${hour < 12 ? 'am' : 'pm'}`;
}
