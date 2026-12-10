/**
 * Works out which country you're in and records it as a stay day.
 *
 * Runs when you move a real distance (iOS wakes the app with a low-power,
 * roughly 3 km accurate fix, even when it is closed) and each time the app
 * opens. Only the country code and date leave the phone.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import { Platform } from 'react-native';

import { api, setAuthToken } from '@/services/api';
import { checkIn } from '@/services/travel';

import { todayIso } from './days';
import { flushJournal, recordJournalPoint } from './journal';

export const COUNTRY_TASK = 'timelines-country-check';
const ENABLED_KEY = 'country-tracking';
const seenKey = (date: string) => `country-seen:${date}`;

export type TrackingState = 'off' | 'background' | 'foreground';

async function ensureAuth() {
  if (api.defaults.headers.common.Authorization) return true;
  const raw = await AsyncStorage.getItem('tokens');
  if (!raw) return false;
  try {
    setAuthToken(JSON.parse(raw).access);
    return true;
  } catch {
    return false;
  }
}

/** Record one sighting. Each country is sent at most once per day. */
export async function recordCountry(code: string, date = todayIso()) {
  const country = code.toUpperCase();
  const seen: string[] = JSON.parse((await AsyncStorage.getItem(seenKey(date))) ?? '[]');
  if (seen.includes(country)) return false;
  if (!(await ensureAuth())) return false;
  await checkIn(country, date);
  await AsyncStorage.setItem(seenKey(date), JSON.stringify([...seen, country]));
  return true;
}

async function placeAt(coords: { latitude: number; longitude: number }) {
  const places = await Location.reverseGeocodeAsync(coords);
  const p = places.find((x) => x.isoCountryCode);
  return { code: p?.isoCountryCode ?? null, town: p?.city || p?.subregion || p?.region || null };
}

// Must be defined when the JS bundle loads, so iOS can run it in the background.
if (Platform.OS !== 'web' && !TaskManager.isTaskDefined(COUNTRY_TASK)) {
  TaskManager.defineTask<{ locations: Location.LocationObject[] }>(COUNTRY_TASK, async ({ data, error }) => {
    if (error || !data?.locations?.length) return;
    const last = data.locations[data.locations.length - 1];
    try {
      const { code, town } = await placeAt(last.coords);
      if (code) await recordCountry(code);
      await recordJournalPoint(last.coords, last.timestamp, town);
    } catch {
      // No network right now. The next move or app open will catch it.
    }
  });
}

export async function isTrackingOn() {
  return (await AsyncStorage.getItem(ENABLED_KEY)) === 'on';
}

export async function trackingState(): Promise<TrackingState> {
  if (!(await isTrackingOn())) return 'off';
  const bg = await Location.getBackgroundPermissionsAsync();
  if (bg.granted && (await Location.hasStartedLocationUpdatesAsync(COUNTRY_TASK).catch(() => false))) {
    return 'background';
  }
  const fg = await Location.getForegroundPermissionsAsync();
  return fg.granted ? 'foreground' : 'off';
}

/** Check right now (used when the app opens). */
export async function checkNow() {
  if (Platform.OS === 'web') return null;
  if (!(await isTrackingOn())) return null;
  const fg = await Location.getForegroundPermissionsAsync();
  if (!fg.granted) return null;
  const pos =
    (await Location.getLastKnownPositionAsync({ maxAge: 15 * 60 * 1000 })) ??
    (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Lowest }));
  const { code, town } = await placeAt(pos.coords);
  if (code) await recordCountry(code);
  await recordJournalPoint(pos.coords, pos.timestamp, town).catch(() => {});
  await flushJournal();
  return code;
}

/** Turn on automatic counting. Asks for "Always" access; falls back to app opens. */
export async function startTracking(): Promise<TrackingState> {
  const fg = await Location.requestForegroundPermissionsAsync();
  if (!fg.granted) return 'off';
  await AsyncStorage.setItem(ENABLED_KEY, 'on');
  const bg = await Location.requestBackgroundPermissionsAsync();
  if (bg.granted) {
    await Location.startLocationUpdatesAsync(COUNTRY_TASK, {
      accuracy: Location.Accuracy.Lowest,
      distanceInterval: 500,
      pausesUpdatesAutomatically: true,
      activityType: Location.ActivityType.Other,
      showsBackgroundLocationIndicator: false,
    });
  }
  await checkNow().catch(() => null);
  return bg.granted ? 'background' : 'foreground';
}

export async function stopTracking() {
  await AsyncStorage.setItem(ENABLED_KEY, 'off');
  if (await Location.hasStartedLocationUpdatesAsync(COUNTRY_TASK).catch(() => false)) {
    await Location.stopLocationUpdatesAsync(COUNTRY_TASK);
  }
}
