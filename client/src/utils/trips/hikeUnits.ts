// Hike numbers in the units people use: miles and feet where the phone uses
// °F (the US and a few others), km and metres elsewhere. Stored metric.

import { usesFahrenheit } from '@/utils/weather/units';

const KM_PER_MI = 1.609344;
const M_PER_FT = 0.3048;

export const imperial = () => usesFahrenheit();

export function distanceLabel(km?: string | number | null) {
  if (km == null || km === '') return null;
  const v = Number(km);
  return imperial() ? `${(v / KM_PER_MI).toFixed(1)} mi` : `${v.toFixed(1)} km`;
}

export function climbLabel(m?: number | null) {
  if (m == null) return null;
  return imperial() ? `↑ ${Math.round(m / M_PER_FT).toLocaleString()} ft` : `↑ ${m.toLocaleString()} m`;
}

export function durationLabel(min?: number | null) {
  if (!min) return null;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return h ? `${h}h${m ? ` ${String(m).padStart(2, '0')}` : ''}` : `${m} min`;
}

// What the person types (in their units) → what we store.
export function kmFromInput(text: string) {
  const v = parseFloat(text.replace(',', '.'));
  if (!Number.isFinite(v) || v <= 0) return null;
  return (imperial() ? v * KM_PER_MI : v).toFixed(2);
}

export function metresFromInput(text: string) {
  const v = parseFloat(text.replace(/[, ]/g, ''));
  if (!Number.isFinite(v) || v < 0) return null;
  return Math.round(imperial() ? v * M_PER_FT : v);
}

export function inputFromKm(km?: string | number | null) {
  if (km == null || km === '') return '';
  const v = Number(km);
  return (imperial() ? v / KM_PER_MI : v).toFixed(1);
}

export function inputFromMetres(m?: number | null) {
  if (m == null) return '';
  return String(Math.round(imperial() ? m / M_PER_FT : m));
}

// "1:15", "1h 15", "75", "1.5" (hours) → minutes.
export function minutesFromInput(text: string) {
  const t = text.trim().toLowerCase();
  if (!t) return null;
  let m = t.match(/^(\d+)\s*[:h]\s*(\d{1,2})?\s*m?$/);
  if (m) return Number(m[1]) * 60 + Number(m[2] ?? 0);
  m = t.match(/^(\d+(?:\.\d+)?)\s*(h|hr|hrs|hours?)$/);
  if (m) return Math.round(Number(m[1]) * 60);
  m = t.match(/^(\d+)\s*(m|min|mins|minutes?)?$/);
  if (m) return Number(m[1]);
  return null;
}

export function inputFromMinutes(min?: number | null) {
  if (!min) return '';
  return `${Math.floor(min / 60)}:${String(min % 60).padStart(2, '0')}`;
}

export const difficultyLabels = { easy: 'Easy', moderate: 'Moderate', hard: 'Hard' } as const;
