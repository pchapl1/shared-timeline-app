import { requireOptionalNativeModule } from 'expo-modules-core';

export type ApplePlace = {
  name: string;
  address: string;
  latitude: number;
  longitude: number;
  city: string;
  neighborhood: string;
  phone: string;
  website: string;
  // Apple's point-of-interest category, e.g. "MKPOICategoryBrewery".
  category: string;
};

type NativeModule = {
  search(
    query: string,
    near: number[] | null,
    radiusMeters: number | null
  ): Promise<ApplePlace[]>;
  travelTimes(legs: number[][], mode: string): Promise<number[]>;
};

// Lets the web preview show sample results. Never set in the app.
const mock = (globalThis as { __APPLE_PLACES_MOCK__?: NativeModule })
  .__APPLE_PLACES_MOCK__;

const native = mock ?? requireOptionalNativeModule<NativeModule>('ApplePlaces');

export const isPlaceSearchAvailable = native != null;

export async function searchPlaces(
  query: string,
  near?: { latitude: number; longitude: number } | null,
  radiusMeters?: number
): Promise<ApplePlace[]> {
  if (!native || !query.trim()) return [];

  return native.search(
    query.trim(),
    near ? [near.latitude, near.longitude] : null,
    radiusMeters ?? null
  );
}

export type TravelMode = 'walk' | 'drive';

import { distanceMeters, type Point } from './geo';

export { distanceMeters };

// Seconds for each leg between consecutive points, or null when unknown.
export async function travelTimes(
  points: Point[],
  mode: TravelMode
): Promise<(number | null)[]> {
  const legs = points.slice(1).map((to, index) => {
    const from = points[index];
    return [from.latitude, from.longitude, to.latitude, to.longitude];
  });

  if (!legs.length) return [];

  if (!native) {
    return legs.map(([a, b, c, d]) => estimateSeconds(a, b, c, d, mode));
  }

  const seconds = await native.travelTimes(legs, mode);
  return seconds.map((value, index) =>
    value >= 0 ? value : estimateSeconds(...(legs[index] as [number, number, number, number]), mode)
  );
}

// A rough fallback: straight-line distance with a detour factor.
function estimateSeconds(
  fromLat: number,
  fromLng: number,
  toLat: number,
  toLng: number,
  mode: TravelMode
): number {
  const meters =
    distanceMeters(
      { latitude: fromLat, longitude: fromLng },
      { latitude: toLat, longitude: toLng }
    ) * 1.3;
  const metersPerSecond = mode === 'walk' ? 1.3 : 8;

  return meters / metersPerSecond;
}
