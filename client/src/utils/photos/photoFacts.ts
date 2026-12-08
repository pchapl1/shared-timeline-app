// Date and place from a photo's EXIF data, so a memory can start from its
// photos (round 1 decision: quick add from photos).

import * as Location from 'expo-location';
import type { ImagePickerAsset } from 'expo-image-picker';

export type PhotoFacts = {
  date: Date | null;
  latitude: number | null;
  longitude: number | null;
};

function num(v: unknown): number | null {
  const n = typeof v === 'string' ? Number(v) : typeof v === 'number' ? v : NaN;
  return Number.isFinite(n) ? n : null;
}

export function factsFrom(asset: ImagePickerAsset): PhotoFacts {
  const exif = (asset.exif ?? {}) as Record<string, any>;
  // iOS nests these under {Exif} and {GPS}; Android has flat keys.
  const ex = exif['{Exif}'] ?? exif;
  const gps = exif['{GPS}'] ?? exif;

  let date: Date | null = null;
  const raw: string | undefined = ex.DateTimeOriginal ?? ex.DateTimeDigitized ?? exif.DateTime;
  const m = raw?.match(/^(\d{4}):(\d{2}):(\d{2})/);
  if (m) date = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 12);

  let latitude = num(gps.Latitude ?? gps.GPSLatitude);
  let longitude = num(gps.Longitude ?? gps.GPSLongitude);
  if (latitude !== null && (gps.LatitudeRef ?? gps.GPSLatitudeRef) === 'S') latitude = -Math.abs(latitude);
  if (longitude !== null && (gps.LongitudeRef ?? gps.GPSLongitudeRef) === 'W') longitude = -Math.abs(longitude);
  if (latitude === 0 && longitude === 0) latitude = longitude = null;

  return { date, latitude, longitude };
}

// The first photo that has each fact wins.
export function factsFromAll(assets: ImagePickerAsset[]): PhotoFacts {
  const all = assets.map(factsFrom);
  const withDate = all.find((f) => f.date);
  const withPlace = all.find((f) => f.latitude !== null && f.longitude !== null);
  return {
    date: withDate?.date ?? null,
    latitude: withPlace?.latitude ?? null,
    longitude: withPlace?.longitude ?? null,
  };
}

export async function placeName(latitude: number, longitude: number): Promise<string | null> {
  try {
    const [p] = await Location.reverseGeocodeAsync({ latitude, longitude });
    if (!p) return null;
    const town = p.city ?? p.subregion ?? p.region;
    return [town, p.country].filter(Boolean).join(', ') || null;
  } catch {
    return null;
  }
}
