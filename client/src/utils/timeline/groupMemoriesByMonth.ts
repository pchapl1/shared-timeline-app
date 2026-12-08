import { format, parseISO } from 'date-fns';

import { tripPhase } from '@/utils/trips/tripDates';

import type { Memory } from '@/types/memory';
import type { Trip } from '@/types/trip';
import type { TimelineItem, TimelineMonth } from '@/types/timeline';

// Builds the timeline month by month. Memories that belong to a trip that
// has started fold into one chapter card for that trip, placed on the
// trip's start date. Future trips stay out: they have the countdown card.
export function groupMemoriesByMonth(
  memories: Memory[],
  trips: Trip[] = []
): TimelineMonth[] {
  const chapterTrips = new Map<number, Trip>();
  for (const trip of trips) {
    if (tripPhase(trip) !== 'upcoming') {
      chapterTrips.set(trip.id, trip);
    }
  }

  const tripMemories = new Map<number, Memory[]>();
  const items: TimelineItem[] = [];

  for (const memory of memories) {
    if (memory.trip && chapterTrips.has(memory.trip)) {
      const list = tripMemories.get(memory.trip) ?? [];
      list.push(memory);
      tripMemories.set(memory.trip, list);
      continue;
    }

    items.push({
      kind: 'memory',
      key: `memory-${memory.id}`,
      date: memory.memory_date,
      memory,
    });
  }

  for (const trip of chapterTrips.values()) {
    items.push({
      kind: 'trip',
      key: `trip-${trip.id}`,
      date: trip.start_date,
      trip,
      memories: tripMemories.get(trip.id) ?? [],
    });
  }

  items.sort(
    (a, b) => parseISO(b.date).getTime() - parseISO(a.date).getTime()
  );

  const groups = new Map<string, TimelineMonth>();

  for (const item of items) {
    const date = parseISO(item.date);
    const monthKey = format(date, 'yyyy-MM');

    if (!groups.has(monthKey)) {
      groups.set(monthKey, {
        monthKey,
        monthLabel: format(date, 'MMMM yyyy'),
        items: [],
      });
    }

    groups.get(monthKey)?.items.push(item);
  }

  return Array.from(groups.values());
}
