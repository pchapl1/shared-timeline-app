// Dark / light / "Follow the sun" for the whole app.
//
// The choice is saved on the device. When the look changes, the palette in
// @/theme/colors is swapped and the screens below this provider are remounted
// so every style is rebuilt. Navigation state lives above it, so you stay on
// the same screen. "Follow the sun" only changes when the app opens or comes
// back to the front, never while you're scrolling.

import { Fragment, createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { AppState, Appearance, Platform, useColorScheme } from 'react-native';

import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';
import * as SystemUI from 'expo-system-ui';

import { colors } from '@/theme/colors';
import { applyPalette, getThemeVersion, schemeOf, type PaletteId, type Scheme } from '@/theme/scheme';
import { sunPhase, type SunPhase } from '@/theme/sun';

export type AppearancePref = 'sun' | 'system' | 'dark' | 'light';

// Phillip's pick (Dec 8): Follow the sun is the default look.
export const DEFAULT_APPEARANCE: AppearancePref = 'sun';

const STORAGE_KEY = 'appearance';
const PLACE_KEY = 'appearance.place';
const PREFS: AppearancePref[] = ['sun', 'system', 'dark', 'light'];

type Place = { lat: number; lon: number };

type ThemeState = {
  preference: AppearancePref;
  palette: PaletteId;
  scheme: Scheme;
  setPreference: (pref: AppearancePref) => void;
};

const ThemeContext = createContext<ThemeState>({
  preference: DEFAULT_APPEARANCE,
  palette: 'dark',
  scheme: 'dark',
  setPreference: () => {},
});

// Where you roughly are, for sunrise and sunset. Never asks for permission:
// uses the last known position only if location is already allowed.
async function findPlace(): Promise<Place | null> {
  try {
    const saved = await AsyncStorage.getItem(PLACE_KEY);
    let place: Place | null = saved ? JSON.parse(saved) : null;
    if (Platform.OS !== 'web') {
      const perm = await Location.getForegroundPermissionsAsync();
      if (perm.granted) {
        const pos = await Location.getLastKnownPositionAsync();
        if (pos) {
          // Rounded: sunrise doesn't need more than a city's accuracy.
          place = { lat: Math.round(pos.coords.latitude * 10) / 10, lon: Math.round(pos.coords.longitude * 10) / 10 };
          AsyncStorage.setItem(PLACE_KEY, JSON.stringify(place)).catch(() => {});
        }
      }
    }
    return place;
  } catch {
    return null;
  }
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [preference, setPref] = useState<AppearancePref | null>(null);
  const [phase, setPhase] = useState<SunPhase>(() => sunPhase(new Date()));
  // Wait for the first sunrise/sunset check so the app doesn't flash one look then another.
  const [sunReady, setSunReady] = useState(false);
  const system = useColorScheme();

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((v) => setPref(PREFS.includes(v as AppearancePref) ? (v as AppearancePref) : DEFAULT_APPEARANCE))
      .catch(() => setPref(DEFAULT_APPEARANCE));
  }, []);

  // Follow the sun: work out the look on open and each time the app comes back.
  useEffect(() => {
    if (preference !== 'sun') return;
    let cancelled = false;
    const update = () =>
      findPlace().then((place) => {
        if (cancelled) return;
        setPhase(sunPhase(new Date(), place));
        setSunReady(true);
      });
    update();
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') update();
    });
    return () => {
      cancelled = true;
      sub.remove();
    };
  }, [preference]);

  const palette: PaletteId =
    preference === 'sun'
      ? phase
      : preference === 'light' || (preference === 'system' && system === 'light')
        ? 'light'
        : 'dark';
  const scheme = schemeOf(palette);

  // Native pieces (date pickers, alerts, the keyboard) match the look.
  useEffect(() => {
    if (!preference) return;
    try {
      Appearance.setColorScheme(preference === 'system' ? 'unspecified' : scheme);
    } catch {
      // Not available on every platform (web).
    }
  }, [preference, scheme]);

  // Swap the palette before anything below renders with it.
  applyPalette(palette);
  const version = getThemeVersion();

  useEffect(() => {
    SystemUI.setBackgroundColorAsync(colors.background).catch(() => {});
  }, [version]);

  const setPreference = useCallback((pref: AppearancePref) => {
    setPref(pref);
    AsyncStorage.setItem(STORAGE_KEY, pref).catch(() => {});
  }, []);

  if (!preference || (preference === 'sun' && !sunReady)) return null;

  return (
    <ThemeContext.Provider value={{ preference, palette, scheme, setPreference }}>
      <Fragment key={version}>{children}</Fragment>
    </ThemeContext.Provider>
  );
}

export function useAppTheme() {
  return useContext(ThemeContext);
}
