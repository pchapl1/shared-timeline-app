import { differenceInCalendarDays, format, parseISO } from 'date-fns';

import type { Trip } from '@/types/trip';

export type TripPhase = 'upcoming' | 'during' | 'past';

export function tripPhase(trip: Trip, today = new Date()): TripPhase {
  const start = parseISO(trip.start_date);
  const end = trip.end_date ? parseISO(trip.end_date) : start;

  if (differenceInCalendarDays(start, today) > 0) return 'upcoming';
  if (differenceInCalendarDays(today, end) > 0) return 'past';
  return 'during';
}

export function daysUntilTrip(trip: Trip, today = new Date()) {
  return differenceInCalendarDays(parseISO(trip.start_date), today);
}

// "Mar 3 – 14", "Mar 28 – Apr 4", or "Dec 30, 2026 – Jan 4, 2027"
export function formatTripDates(trip: Trip) {
  const start = parseISO(trip.start_date);
  if (!trip.end_date) return format(start, 'MMM d, yyyy');

  const end = parseISO(trip.end_date);
  if (start.getFullYear() !== end.getFullYear()) {
    return `${format(start, 'MMM d, yyyy')} – ${format(end, 'MMM d, yyyy')}`;
  }
  if (start.getMonth() === end.getMonth()) {
    return `${format(start, 'MMM d')} – ${format(end, 'd')}`;
  }
  return `${format(start, 'MMM d')} – ${format(end, 'MMM d')}`;
}
