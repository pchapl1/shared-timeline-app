// The trip itinerary: bookings and scheduled ideas, day by day.

import { distanceMeters } from '../../../modules/apple-places/geo';

import type { TripBooking, TripIdea } from '@/types/trip';

export type ItineraryItem =
  | { type: 'booking'; id: number; booking: TripBooking; time: string | null; order: number | null }
  | { type: 'idea'; id: number; idea: TripIdea; time: string | null; order: number | null };

export type ItineraryDay = { date: string | null; items: ItineraryItem[] };

export type Point = { latitude: number; longitude: number };

export function ideaPoint(idea: TripIdea): Point | null {
  if (idea.latitude == null || idea.longitude == null) return null;
  return { latitude: Number(idea.latitude), longitude: Number(idea.longitude) };
}

export function itemPoint(item: ItineraryItem): Point | null {
  return item.type === 'idea' ? ideaPoint(item.idea) : null;
}

// Within a day: a saved order wins; otherwise timed things by time, then the rest.
function compareItems(a: ItineraryItem, b: ItineraryItem) {
  if (a.order != null && b.order != null) return a.order - b.order;
  if (a.order != null) return -1;
  if (b.order != null) return 1;
  if (a.time && b.time) return a.time.localeCompare(b.time);
  if (a.time) return -1;
  if (b.time) return 1;
  return 0;
}

export function buildItinerary(bookings: TripBooking[], ideas: TripIdea[]): ItineraryDay[] {
  const items: ItineraryItem[] = [
    ...bookings.map((booking) => ({
      type: 'booking' as const,
      id: booking.id,
      booking,
      time: booking.time,
      order: booking.day_order,
    })),
    ...ideas
      .filter((idea) => idea.scheduled_date)
      .map((idea) => ({
        type: 'idea' as const,
        id: idea.id,
        idea,
        time: idea.scheduled_time,
        order: idea.day_order,
      })),
  ];

  const days = new Map<string, ItineraryItem[]>();
  for (const item of items) {
    const date = item.type === 'booking' ? item.booking.date : item.idea.scheduled_date;
    const key = date ?? 'none';
    days.set(key, [...(days.get(key) ?? []), item]);
  }

  return [...days.keys()]
    .sort((a, b) => (a === 'none' ? 1 : b === 'none' ? -1 : a.localeCompare(b)))
    .map((key) => ({
      date: key === 'none' ? null : key,
      items: [...days.get(key)!].sort(compareItems),
    }));
}

export function moveItem<T>(list: T[], from: number, to: number): T[] {
  if (to < 0 || to >= list.length) return list;
  const next = [...list];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

function routeLength(points: Point[]) {
  let total = 0;
  for (let i = 1; i < points.length; i += 1) total += distanceMeters(points[i - 1], points[i]);
  return total;
}

// Shortest order through a set of stops, starting near `start` when given.
// Nearest-next first, then 2-opt swaps to untangle crossings.
export function shortestOrder<T>(stops: T[], pointOf: (stop: T) => Point, start?: Point | null): T[] {
  if (stops.length < 3 && !start) return stops;

  const remaining = [...stops];
  const ordered: T[] = [];
  let here = start ?? pointOf(remaining[0]);

  while (remaining.length) {
    let best = 0;
    for (let i = 1; i < remaining.length; i += 1) {
      if (distanceMeters(here, pointOf(remaining[i])) < distanceMeters(here, pointOf(remaining[best]))) {
        best = i;
      }
    }
    const [next] = remaining.splice(best, 1);
    ordered.push(next);
    here = pointOf(next);
  }

  const lengthOf = (list: T[]) => routeLength([...(start ? [start] : []), ...list.map(pointOf)]);
  let improved = true;
  let route = ordered;

  while (improved) {
    improved = false;
    for (let i = 0; i < route.length - 1; i += 1) {
      for (let j = i + 1; j < route.length; j += 1) {
        const candidate = [...route.slice(0, i), ...route.slice(i, j + 1).reverse(), ...route.slice(j + 1)];
        if (lengthOf(candidate) + 1 < lengthOf(route)) {
          route = candidate;
          improved = true;
        }
      }
    }
  }

  return route;
}

// "Plan my route" for one day. Things with a set time (a booking, a dinner at 7)
// stay where they are; untimed stops with a place are put in the shortest order
// between them. Stops without a place keep their spot at the end.
export function planDayRoute(items: ItineraryItem[], start?: Point | null): ItineraryItem[] {
  const movable = items.filter((item) => !item.time && itemPoint(item));
  const placeless = items.filter((item) => !item.time && !itemPoint(item));

  if (movable.length < 2) return items;

  // First try routing through everything with a place, timed stops included.
  // If the timed stops still come out in time order, that's the best day.
  const located = items.filter((item) => itemPoint(item));
  const fullRoute = shortestOrder(located, (item) => itemPoint(item)!, start);
  const timedInRoute = fullRoute.filter((item) => item.time).map((item) => item.time!);
  const inTimeOrder = timedInRoute.every((time, i) => i === 0 || timedInRoute[i - 1] <= time);
  const timedWithoutPlace = items.some((item) => item.time && !itemPoint(item));

  if (inTimeOrder && !timedWithoutPlace) {
    return [...fullRoute, ...placeless];
  }

  // Otherwise timed things keep their spot in the day, and the other slots
  // are filled with the shortest route, then anything without a place.
  const route = shortestOrder(movable, (item) => itemPoint(item)!, start);
  const fill = [...route, ...placeless];
  return items.map((item) => (item.time ? item : fill.shift()!));
}

export function formatTravel(seconds: number | null, mode: 'walk' | 'drive') {
  if (seconds == null) return null;
  const minutes = Math.max(1, Math.round(seconds / 60));
  const amount = minutes >= 60 ? `${Math.floor(minutes / 60)} h ${minutes % 60} min` : `${minutes} min`;
  return `${amount} ${mode === 'walk' ? 'walk' : 'drive'}`;
}

export function formatDistance(meters: number) {
  const miles = meters / 1609.34;
  if (miles < 0.1) return `${Math.round(meters * 3.281)} ft`;
  return `${miles < 10 ? miles.toFixed(1) : Math.round(miles)} mi`;
}
