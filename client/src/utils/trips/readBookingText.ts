// Turns the text an iPhone reads from a booking screenshot into a best
// guess for the booking form. Everything here is a guess: the person
// checks the fields before saving.

import { format } from 'date-fns';

import type { TripBookingKind } from '@/types/trip';

export type BookingGuess = {
  kind?: TripBookingKind;
  title?: string;
  date?: string; // yyyy-MM-dd
  endDate?: string; // yyyy-MM-dd
  time?: string; // HH:mm
  confirmation?: string;
};

const MONTHS: Record<string, number> = {
  jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5,
  jul: 6, aug: 7, sep: 8, sept: 8, oct: 9, nov: 10, dec: 11,
};

const KIND_WORDS: [TripBookingKind, RegExp][] = [
  ['flight', /\b(flight|airlines?|airways|boarding|departure|depart|arrival|gate|seat|terminal|itinerary)\b/i],
  ['lodging', /\b(hotel|check[- ]?in|check[- ]?out|nights?|room|airbnb|inn|ryokan|resort|hostel|suite|lodging|stay)\b/i],
  ['car', /\b(car rental|rent a car|rental car|pick[- ]?up|drop[- ]?off|hertz|avis|enterprise|sixt|budget|national|alamo|vehicle)\b/i],
  ['event', /\b(tickets?|admission|event|concert|show|museum|tour|entry|venue|seat \w+ row)\b/i],
];

function pad(n: number) {
  return String(n).padStart(2, '0');
}

function toIso(year: number, month: number, day: number) {
  const d = new Date(year, month, day);
  if (d.getMonth() !== month || d.getDate() !== day) return undefined;
  return format(d, 'yyyy-MM-dd');
}

// Finds every date in the text, in reading order.
export function findDates(text: string, fallbackYear: number): string[] {
  const found: { index: number; iso: string }[] = [];
  const add = (index: number, iso?: string) => iso && found.push({ index, iso });

  // 2026-12-20
  for (const m of text.matchAll(/\b(20\d\d)-(\d\d)-(\d\d)\b/g)) {
    add(m.index!, toIso(+m[1], +m[2] - 1, +m[3]));
  }
  // Dec 20, 2026 / December 20 / Sat, Dec 20
  for (const m of text.matchAll(/\b(jan|feb|mar|apr|may|jun|jul|aug|sept?|oct|nov|dec)[a-z]*\.?\s+(\d{1,2})(?:st|nd|rd|th)?(?:,?\s+(20\d\d))?\b/gi)) {
    add(m.index!, toIso(m[3] ? +m[3] : fallbackYear, MONTHS[m[1].toLowerCase()], +m[2]));
  }
  // 20 Dec 2026 / 20 December
  for (const m of text.matchAll(/\b(\d{1,2})\s+(jan|feb|mar|apr|may|jun|jul|aug|sept?|oct|nov|dec)[a-z]*\.?(?:,?\s+(20\d\d))?\b/gi)) {
    add(m.index!, toIso(m[3] ? +m[3] : fallbackYear, MONTHS[m[2].toLowerCase()], +m[1]));
  }
  // 12/20/2026 (US order)
  for (const m of text.matchAll(/\b(\d{1,2})\/(\d{1,2})\/(20\d\d|\d\d)\b/g)) {
    const year = m[3].length === 2 ? 2000 + +m[3] : +m[3];
    add(m.index!, toIso(year, +m[1] - 1, +m[2]));
  }

  return found
    .sort((a, b) => a.index - b.index)
    .map((f) => f.iso)
    .filter((iso, i, all) => all.indexOf(iso) === i);
}

export function findTime(text: string): string | undefined {
  const m = text.match(/\b(\d{1,2}):(\d{2})\s*([ap]\.?m\.?)?/i);
  if (!m) return undefined;
  let hour = +m[1];
  const minute = +m[2];
  if (hour > 23 || minute > 59) return undefined;
  const ampm = m[3]?.toLowerCase().replace(/\./g, '');
  if (ampm === 'pm' && hour < 12) hour += 12;
  if (ampm === 'am' && hour === 12) hour = 0;
  return `${pad(hour)}:${pad(minute)}`;
}

export function findConfirmation(text: string): string | undefined {
  const labelled = text.matchAll(
    /\b(?:confirmation|booking|reservation|record locator|pnr|conf\.?|reference|ref\.?)\s*(?:number|code|no\.?|#)?\s*[:#]?\s*([A-Z0-9]{5,12})\b/gi
  );
  for (const m of labelled) {
    // Codes have digits or are all capitals; this skips words like "confirmed".
    if (/\d/.test(m[1]) || /^[A-Z]{5,}$/.test(m[1])) return m[1].toUpperCase();
  }

  // A lone 6-character code with letters and digits, like K7Q2LM.
  const loose = text.match(/\b(?=[A-Z0-9]{6}\b)(?=[A-Z0-9]*\d)(?=[A-Z0-9]*[A-Z])[A-Z0-9]{6}\b/);
  return loose?.[0];
}

export function guessKind(text: string): TripBookingKind {
  let best: TripBookingKind = 'other';
  let bestScore = 0;
  for (const [kind, words] of KIND_WORDS) {
    const score = (text.match(new RegExp(words.source, 'gi')) ?? []).length;
    if (score > bestScore) {
      best = kind;
      bestScore = score;
    }
  }
  // Two airport codes with an arrow or "to" between them is a flight.
  if (/\b[A-Z]{3}\s*(?:→|->|–|-|to)\s*[A-Z]{3}\b/.test(text)) return 'flight';
  return best;
}

function guessTitle(lines: string[], kind: TripBookingKind): string | undefined {
  const text = lines.join('\n');

  if (kind === 'flight') {
    const route = text.match(/\b([A-Z]{3})\s*(?:→|->|–|-|to)\s*([A-Z]{3})\b/);
    const number = text.match(/\b([A-Z]{2}|[A-Z]\d|\d[A-Z])\s?(\d{1,4})\b/);
    if (route) {
      return `${route[1]} to ${route[2]}${number ? `, ${number[1]} ${number[2]}` : ''}`;
    }
  }

  // Places usually name themselves: prefer a line like "Hotel Gracery".
  if (kind === 'lodging') {
    const place = lines.find((line) => /\b(hotel|inn|ryokan|resort|hostel|airbnb|suites?)\b/i.test(line) && line.length < 60);
    if (place) return place.trim();
  }

  // Otherwise the first line that reads like a name, skipping
  // "Your booking is confirmed" and the like.
  return lines
    .find(
      (line) =>
        /[a-z]{3}/i.test(line) &&
        line.length > 4 &&
        line.length < 50 &&
        !/\d{3,}/.test(line) &&
        !/\b(your|confirmed|confirmation|thank|receipt|booking|reservation|tickets?)\b/i.test(line)
    )
    ?.trim();
}

export function readBookingText(lines: string[], fallbackYear = new Date().getFullYear()): BookingGuess {
  const clean = lines.map((line) => line.trim()).filter(Boolean);
  const text = clean.join('\n');
  const kind = guessKind(text);
  const dates = findDates(text, fallbackYear);

  return {
    kind,
    title: guessTitle(clean, kind),
    date: dates[0],
    endDate: kind === 'lodging' || kind === 'car' ? dates[1] : undefined,
    time: findTime(text),
    confirmation: findConfirmation(text),
  };
}
