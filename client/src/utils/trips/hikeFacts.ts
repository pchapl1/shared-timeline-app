// Fun comparisons for the Trail log (Phillip loved these, Dec 9):
// climb against landmarks, distance against well-known routes, time on trail.

import { distanceLabel } from '@/utils/trips/hikeUnits';

const CLIMBS: [string, number][] = [
  ['the Space Needle', 184],
  ['the Eiffel Tower', 330],
  ['the Empire State Building', 443],
  ['the Burj Khalifa', 828],
  ['Half Dome from the valley', 1444],
  ['Mount Rainier', 4392],
  ['Mount Everest', 8849],
];

const ROUTES: [string, number][] = [
  ['the Golden Gate Bridge', 2.74],
  ['a marathon', 42.195],
  ['Seattle to Portland', 280],
  ['San Francisco to LA', 615],
  ['the Pacific Crest Trail', 4270],
];

const times = (n: number) => (n < 1.95 ? 'once' : `${Math.round(n)} times`);

function fraction(r: number) {
  if (r >= 0.9) return 'nearly all';
  if (r >= 0.6) return 'two thirds';
  if (r >= 0.45) return 'half';
  if (r >= 0.3) return 'a third';
  if (r >= 0.2) return 'a quarter';
  return `${Math.max(1, Math.round(r * 100))}%`;
}

export function climbFact(m: number) {
  if (!m) return null;
  const everest = CLIMBS[CLIMBS.length - 1][1];
  if (m >= CLIMBS[5][1]) {
    return m >= everest
      ? m / everest < 1.95 ? '⛰️ That’s more than Everest.' : `⛰️ That’s Everest ${times(m / everest)}.`
      : `⛰️ You’ve climbed ${fraction(m / everest)} the way up Everest.`;
  }
  // The biggest landmark you've climbed at least twice reads best ("3 times").
  const twice = CLIMBS.filter(([, h]) => m / h >= 2);
  if (twice.length) {
    const [name, h] = twice[twice.length - 1];
    return `⛰️ That’s ${name} ${times(m / h)}.`;
  }
  const [name, h] = CLIMBS[0];
  return m >= h ? `⛰️ That’s taller than ${name}.` : `⛰️ That’s ${fraction(m / h)} of ${name} so far.`;
}

export function distanceFact(km: number) {
  if (!km) return null;
  const done = ROUTES.filter(([, d]) => km >= d);
  const next = ROUTES[done.length];
  // Close to the next big one? Say that ("nearly all of a marathon").
  if (next && km / next[1] >= 0.45) return `🥾 That’s ${fraction(km / next[1])} of ${next[0]}.`;
  if (!done.length) return `🥾 That’s ${fraction(km / ROUTES[0][1])} of the way across ${ROUTES[0][0]}.`;
  const [name, d] = done[done.length - 1];
  return km / d < 1.95 ? `🥾 That’s more than ${name}.` : `🥾 That’s ${name} ${times(km / d)}.`;
}

export function timeFact(min: number) {
  if (!min) return null;
  const hours = min / 60;
  if (hours >= 24) return `⏱️ ${(hours / 24).toFixed(1)} whole days on the trail.`;
  if (hours >= 4) return `⏱️ ${Math.round(hours)} hours on the trail: about ${Math.round(hours / 2)} movies’ worth.`;
  return `⏱️ ${Math.round(min)} minutes on the trail.`;
}

export function petFact(name: string, km: number) {
  if (!km) return null;
  return `🐾 ${name} has walked ${distanceLabel(km)} with you.`;
}
