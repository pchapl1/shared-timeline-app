// "Near you now": during a trip, the ideas closest to where you are.
// For a chain ("any location"), Apple's place search finds every location
// near you and the closest one is used.

import { useEffect, useState } from 'react';

import * as Location from 'expo-location';

import { distanceMeters, searchPlaces } from '../../../modules/apple-places';
import { ideaPoint, type Point } from '@/utils/trips/itinerary';

import type { TripIdea } from '@/types/trip';

export type NearbyIdea = {
  idea: TripIdea;
  meters: number;
  // Where to go: the idea's own place, or the closest location of a chain.
  point: Point;
  // Other locations of a chain that are also close.
  moreNearby: number;
};

const NEAR_METERS = 3000;

function sameName(idea: string, place: string) {
  const simplify = (text: string) => text.toLowerCase().replace(/[^a-z0-9 ]/g, '').trim();
  const a = simplify(idea);
  const b = simplify(place);
  const firstWords = a.split(' ').slice(0, 2).join(' ');
  return b.includes(firstWords) || a.includes(b);
}

export function useNearbyIdeas(ideas: TripIdea[], enabled: boolean) {
  const [here, setHere] = useState<Point | null>(null);
  const [nearby, setNearby] = useState<NearbyIdea[]>([]);

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;

    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') return;
      const position = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      if (!cancelled) {
        setHere({ latitude: position.coords.latitude, longitude: position.coords.longitude });
      }
    })().catch(() => undefined);

    return () => {
      cancelled = true;
    };
  }, [enabled]);

  const openIdeas = ideas.filter((idea) => !idea.done_at);
  const key = openIdeas.map((idea) => `${idea.id}:${idea.any_location}`).join(',');

  useEffect(() => {
    if (!enabled || !here) return;
    let cancelled = false;

    (async () => {
      const found: NearbyIdea[] = [];

      for (const idea of openIdeas) {
        if (idea.any_location) {
          const places = (await searchPlaces(idea.title, here, NEAR_METERS).catch(() => []))
            .filter((place) => sameName(idea.title, place.name))
            .map((place) => ({
              point: { latitude: place.latitude, longitude: place.longitude },
              meters: distanceMeters(here, place),
            }))
            .filter((place) => place.meters <= NEAR_METERS)
            .sort((a, b) => a.meters - b.meters);

          if (places.length) {
            found.push({
              idea,
              meters: places[0].meters,
              point: places[0].point,
              moreNearby: places.length - 1,
            });
            continue;
          }
        }

        const point = ideaPoint(idea);
        if (!point) continue;
        const meters = distanceMeters(here, point);
        if (meters <= NEAR_METERS) found.push({ idea, meters, point, moreNearby: 0 });
      }

      if (!cancelled) setNearby(found.sort((a, b) => a.meters - b.meters).slice(0, 3));
    })();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, here, key]);

  return { here, nearby };
}
