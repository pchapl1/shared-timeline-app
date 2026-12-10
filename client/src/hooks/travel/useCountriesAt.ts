import { useQuery } from '@tanstack/react-query';
import * as Location from 'expo-location';

type Point = { latitude: number; longitude: number };

const cache = new Map<string, string | null>();
const keyOf = (p: Point) => `${p.latitude.toFixed(2)},${p.longitude.toFixed(2)}`;

/** Country code for a place, using Apple's free on-device geocoder. */
export async function countryOf(p: Point): Promise<string | null> {
  const k = keyOf(p);
  if (cache.has(k)) return cache.get(k)!;
  const mock = (globalThis as any).__GEOCODE_MOCK__ as ((p: Point) => string | null) | undefined;
  let code: string | null = null;
  try {
    if (mock) code = mock(p);
    else {
      const res = await Location.reverseGeocodeAsync(p);
      code = res.find((r) => r.isoCountryCode)?.isoCountryCode?.toUpperCase() ?? null;
    }
  } catch {
    code = null;
  }
  cache.set(k, code);
  return code;
}

/** Unique country codes for a list of places, in order. */
export function useCountriesAt(points: Point[]) {
  const keys = points.map(keyOf);
  return useQuery({
    queryKey: ['travel', 'countries-at', ...keys],
    queryFn: async () => {
      const out: string[] = [];
      for (const p of points) {
        const c = await countryOf(p);
        if (c && !out.includes(c)) out.push(c);
      }
      return out;
    },
    enabled: points.length > 0,
    staleTime: Infinity,
  });
}
