/**
 * Day counting for Visas & days. Plain TypeScript, no React Native, so it
 * can be tested on its own.
 *
 * Dates are ISO strings (YYYY-MM-DD). Internally a date is a whole number
 * of days since 1970-01-01 (UTC), which avoids time-zone surprises.
 */

export const SCHENGEN = new Set([
  'AT', 'BE', 'BG', 'HR', 'CZ', 'DK', 'EE', 'FI', 'FR', 'DE', 'GR', 'HU', 'IS', 'IT', 'LV',
  'LI', 'LT', 'LU', 'MT', 'NL', 'NO', 'PL', 'PT', 'RO', 'SK', 'SI', 'ES', 'SE', 'CH',
]);

/** EU, EEA and Swiss passports move freely in Schengen: no day count. */
export const FREE_MOVEMENT = new Set([
  'AT', 'BE', 'BG', 'HR', 'CY', 'CZ', 'DK', 'EE', 'FI', 'FR', 'DE', 'GR', 'HU', 'IE', 'IT',
  'LV', 'LT', 'LU', 'MT', 'NL', 'PL', 'PT', 'RO', 'SK', 'SI', 'ES', 'SE', 'IS', 'LI', 'NO', 'CH',
]);

export const LIMIT = 90;
export const WINDOW = 180;

export type StayLike = { country: string; entered: string; left: string; transit?: boolean | null };
export type ResidenceLike = { country: string; starts?: string | null; ends?: string | null };

export const toDay = (iso: string) => {
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
  return Math.round(Date.UTC(y, m - 1, d) / 86400000);
};

export const fromDay = (n: number) => new Date(n * 86400000).toISOString().slice(0, 10);

export const todayIso = (now = new Date()) => {
  const p = (x: number) => String(x).padStart(2, '0');
  return `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}`;
};

function livesIn(residences: ResidenceLike[], country: string, day: number) {
  return residences.some(
    (r) =>
      r.country === country &&
      (!r.starts || toDay(r.starts) <= day) &&
      (!r.ends || toDay(r.ends) >= day),
  );
}

/** Every day spent in the zone (any part of a day counts). */
export function zoneDays(
  stays: StayLike[],
  inZone: (country: string) => boolean = (c) => SCHENGEN.has(c),
  residences: ResidenceLike[] = [],
) {
  const days = new Set<number>();
  for (const s of stays) {
    // Changing planes airside never passes passport control, so it doesn't count.
    if (s.transit === true || !inZone(s.country)) continue;
    const a = toDay(s.entered);
    const b = toDay(s.left);
    for (let d = a; d <= b; d++) {
      if (!livesIn(residences, s.country, d)) days.add(d);
    }
  }
  return days;
}

/** Days used in the 180-day window ending on `day`. */
export function usedOn(days: Set<number>, day: number) {
  let n = 0;
  for (let d = day - WINDOW + 1; d <= day; d++) if (days.has(d)) n++;
  return n;
}

export type DaysBack = { from: string; to: string; count: number };

/** When used days drop out of the window, grouped into runs. */
export function daysComingBack(days: Set<number>, today: number, limit = 4): DaysBack[] {
  const back: number[] = [];
  for (let d = today - WINDOW + 1; d <= today; d++) {
    if (days.has(d)) back.push(d + WINDOW);
  }
  const runs: DaysBack[] = [];
  for (const b of back) {
    if (b <= today) continue;
    const last = runs[runs.length - 1];
    if (last && toDay(last.to) === b - 1) {
      last.to = fromDay(b);
      last.count++;
    } else {
      runs.push({ from: fromDay(b), to: fromDay(b), count: 1 });
    }
  }
  return runs.slice(0, limit);
}

/** Staying every day from `start`: the last day you can still be there. */
export function lastDayYouCanStay(days: Set<number>, start: number, extra?: Set<number>) {
  const sim = new Set(days);
  if (extra) extra.forEach((d) => sim.add(d));
  let d = start;
  for (let i = 0; i < WINDOW + 1; i++, d++) {
    sim.add(d);
    if (usedOn(sim, d) > LIMIT) return d - 1 < start ? null : d - 1;
  }
  return d; // never runs out within a window
}

export type Summary = {
  used: number;
  left: number;
  inZoneToday: boolean;
  stayDay: number | null; // day N of the current visit
  leaveBy: string | null; // if you're in the zone now
  back: DaysBack[];
  over: boolean;
};

export function summary(
  stays: StayLike[],
  today: string,
  residences: ResidenceLike[] = [],
): Summary {
  const t = toDay(today);
  const days = zoneDays(stays, undefined, residences);
  const used = usedOn(days, t);
  const inZoneToday = days.has(t);
  let stayDay: number | null = null;
  if (inZoneToday) {
    let d = t;
    while (days.has(d - 1)) d--;
    stayDay = t - d + 1;
  }
  const leave = inZoneToday ? lastDayYouCanStay(days, t) : null;
  return {
    used,
    left: Math.max(0, LIMIT - used),
    inZoneToday,
    stayDay,
    leaveBy: leave === null ? null : fromDay(leave),
    back: daysComingBack(days, t),
    over: used > LIMIT,
  };
}

export type Forecast = {
  tripDays: number;
  peakUsed: number; // the highest count on any day of the trip
  leftAfter: number; // days left on the last day of the trip
  overOn: string | null; // first day you'd be over 90
  leaveBy: string | null; // last safe day, if you'd go over
};

/** What a planned stay in the zone does to your count. */
export function forecast(
  stays: StayLike[],
  start: string,
  end: string,
  residences: ResidenceLike[] = [],
): Forecast {
  const days = zoneDays(stays, undefined, residences);
  const a = toDay(start);
  const b = Math.max(a, toDay(end));
  const sim = new Set(days);
  for (let d = a; d <= b; d++) sim.add(d);
  let peak = 0;
  let overOn: number | null = null;
  for (let d = a; d <= b; d++) {
    const u = usedOn(sim, d);
    peak = Math.max(peak, u);
    if (u > LIMIT && overOn === null) overOn = d;
  }
  return {
    tripDays: b - a + 1,
    peakUsed: peak,
    leftAfter: Math.max(0, LIMIT - usedOn(sim, b)),
    overOn: overOn === null ? null : fromDay(overOn),
    leaveBy: overOn === null ? null : fromDay(overOn - 1),
  };
}

/** Day N of the current visit to a (non-Schengen) country. */
export function currentVisit(stays: StayLike[], country: string, today: string) {
  const days = zoneDays(stays, (c) => c === country);
  const t = toDay(today);
  if (!days.has(t)) return null;
  let d = t;
  while (days.has(d - 1)) d--;
  return { since: fromDay(d), day: t - d + 1 };
}

export const hasFreeMovement = (passports: string[]) =>
  passports.some((p) => FREE_MOVEMENT.has(p.toUpperCase()));

/** One-day Schengen stays from location that might have been a layover. */
export function possibleLayovers<T extends StayLike & { source?: string }>(stays: T[], today: string) {
  const t = toDay(today);
  const all = zoneDays(stays.filter((s) => s.transit !== true));
  return stays.filter((s) => {
    if (s.source !== 'location' || s.transit !== null || s.entered !== s.left) return false;
    if (!SCHENGEN.has(s.country)) return false;
    const d = toDay(s.entered);
    return d < t && !all.has(d - 1) && !all.has(d + 1);
  });
}
