// Which "Follow the sun" look fits right now, from sunrise and sunset
// where you are (or 7 am / 6 pm when we don't know where you are).

export type SunPhase = 'morning' | 'day' | 'evening' | 'night';

const RAD = Math.PI / 180;

// Sunrise and sunset in local hours (0–24) for a date and place.
// NOAA's simplified formula; good to a few minutes, which is plenty here.
// Returns null when the sun doesn't rise or doesn't set that day.
export function sunTimes(date: Date, lat: number, lon: number): { rise: number; set: number } | 'polarDay' | 'polarNight' {
  const start = new Date(date.getFullYear(), 0, 0);
  const day = Math.floor((date.getTime() - start.getTime()) / 86400000);
  const g = ((2 * Math.PI) / 365) * (day - 1 + 0.5);
  const eqTime =
    229.18 *
    (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
  const decl =
    0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) +
    0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
  const cosHa =
    Math.cos(90.833 * RAD) / (Math.cos(lat * RAD) * Math.cos(decl)) - Math.tan(lat * RAD) * Math.tan(decl);
  if (cosHa > 1) return 'polarNight';
  if (cosHa < -1) return 'polarDay';
  const ha = Math.acos(cosHa) / RAD;
  const tzOffset = -date.getTimezoneOffset(); // minutes east of UTC
  const noon = 720 - 4 * lon - eqTime + tzOffset;
  const wrap = (m: number) => (((m / 60) % 24) + 24) % 24;
  return { rise: wrap(noon - 4 * ha), set: wrap(noon + 4 * ha) };
}

export function sunPhase(date: Date, place?: { lat: number; lon: number } | null): SunPhase {
  const times = place ? sunTimes(date, place.lat, place.lon) : { rise: 7, set: 18 };
  if (times === 'polarDay') return 'day';
  if (times === 'polarNight') return 'night';
  const h = date.getHours() + date.getMinutes() / 60;
  const { rise, set } = times;
  if (h >= rise - 0.5 && h < rise + 2.5) return 'morning';
  if (h >= rise + 2.5 && h < set - 1) return 'day';
  if (h >= set - 1 && h < set + 2) return 'evening';
  return 'night';
}
