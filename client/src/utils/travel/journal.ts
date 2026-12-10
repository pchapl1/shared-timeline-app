/**
 * The automatic travel journal. While one of your trips is on (a day either
 * side counts), each move the location task sees is kept as a rough point
 * (within a mile or two) with the town name, and sent in small batches. Outside trips
 * nothing is kept. Only you see your journal.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';

import { api } from '@/services/api';
import { getTrips } from '@/services/trips';
import { canUse } from '@/utils/plus/plus';

import { todayIso } from './days';

const ON_KEY = 'travel-journal';
const WINDOWS_KEY = 'journal-trip-windows';
const QUEUE_KEY = 'journal-queue';

type Point = { at: string; latitude: number; longitude: number; place?: string };

export async function isJournalOn() {
  return canUse('travel_journal') && (await AsyncStorage.getItem(ON_KEY)) !== 'off';
}

export async function setJournalOn(on: boolean) {
  await AsyncStorage.setItem(ON_KEY, on ? 'on' : 'off');
  if (!on) await AsyncStorage.removeItem(QUEUE_KEY);
}

const shift = (iso: string, days: number) => {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
};

/** Remember your trip dates so the background task knows when to keep points. */
export async function refreshTripWindows() {
  const today = todayIso();
  const trips = await getTrips();
  const windows = trips
    .filter((t) => (t.kind ?? 'trip') === 'trip')
    .map((t) => [shift(t.start_date, -1), shift(t.end_date || t.start_date, 1)])
    .filter(([, end]) => end >= today);
  await AsyncStorage.setItem(WINDOWS_KEY, JSON.stringify(windows));
}

async function onTripToday(day: string) {
  const windows: [string, string][] = JSON.parse((await AsyncStorage.getItem(WINDOWS_KEY)) ?? '[]');
  return windows.some(([s, e]) => s <= day && day <= e);
}

/** Keep one point if a trip is on, then try to send what's waiting. */
export async function recordJournalPoint(
  coords: { latitude: number; longitude: number },
  at: number,
  place?: string | null,
) {
  if (!(await isJournalOn())) return;
  const when = new Date(at);
  if (!(await onTripToday(when.toISOString().slice(0, 10)))) return;
  const queue: Point[] = JSON.parse((await AsyncStorage.getItem(QUEUE_KEY)) ?? '[]');
  queue.push({
    at: when.toISOString(),
    latitude: Math.round(coords.latitude * 1000) / 1000,
    longitude: Math.round(coords.longitude * 1000) / 1000,
    ...(place ? { place: place.slice(0, 120) } : {}),
  });
  await AsyncStorage.setItem(QUEUE_KEY, JSON.stringify(queue.slice(-500)));
  await flushJournal();
}

export async function flushJournal() {
  if (!api.defaults.headers.common.Authorization) return;
  const queue: Point[] = JSON.parse((await AsyncStorage.getItem(QUEUE_KEY)) ?? '[]');
  if (!queue.length) return;
  const batch = queue.slice(0, 200);
  try {
    await api.post('/journal/points/', { points: batch });
    const rest: Point[] = JSON.parse((await AsyncStorage.getItem(QUEUE_KEY)) ?? '[]');
    await AsyncStorage.setItem(QUEUE_KEY, JSON.stringify(rest.slice(batch.length)));
  } catch {
    // Offline: they stay queued for the next move or app open.
  }
}
