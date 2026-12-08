// Keeps the Next trip widget and the travel-day Live Activity up to date.
// Runs when the app opens. Does nothing unless the widget extension is in
// the build (WIDGETS_IN_BUILD), so builds without it never crash.

import { Platform } from 'react-native';
import { addDays, differenceInCalendarDays, format, parseISO, startOfDay } from 'date-fns';

import { getTrips } from '@/services/trips';
import { getTripBookings } from '@/services/tripPlanning';
import { canUse } from '@/utils/plus/plus';

import type { Trip } from '@/types/trip';

/**
 * Widgets need a new iOS extension target, which needs one interactive
 * build from the Mac to set up signing (like the share extension). To turn on:
 *  1. package.json: remove "expo-widgets" from expo.autolinking.exclude
 *  2. app.json plugins: ["expo-widgets", {
 *       "groupIdentifier": "group.com.openpassagestudios.timelines",
 *       "widgets": [{ "name": "NextTrip", "displayName": "Next trip",
 *         "description": "Days until your next trip",
 *         "supportedFamilies": ["systemSmall", "systemMedium",
 *           "accessoryRectangular", "accessoryInline", "accessoryCircular"] }] }]
 *  3. set WIDGETS_IN_BUILD = true
 *  4. run `npx eas-cli@latest build -p ios --profile production --auto-submit` from the Mac
 */
export const WIDGETS_IN_BUILD = false;

const when = (t: Trip) => {
  const s = parseISO(t.start_date);
  const e = parseISO(t.end_date || t.start_date);
  return format(s, 'MMM') === format(e, 'MMM') ? `${format(s, 'MMM d')} – ${format(e, 'd')}` : `${format(s, 'MMM d')} – ${format(e, 'MMM d')}`;
};

export async function syncWidgets() {
  if (Platform.OS !== 'ios' || !WIDGETS_IN_BUILD || !canUse('widgets')) return;
  /* eslint-disable @typescript-eslint/no-require-imports */
  const NextTrip = require('@/widgets/NextTripWidget').default;
  const TripDay = require('@/widgets/TripDayActivity').default;
  /* eslint-enable @typescript-eslint/no-require-imports */

  const today = startOfDay(new Date());
  const trips = (await getTrips())
    .filter((t) => (t.kind ?? 'trip') === 'trip' && parseISO(t.end_date || t.start_date) >= today)
    .sort((a, b) => a.start_date.localeCompare(b.start_date));
  const trip = trips[0];

  if (!trip) {
    NextTrip.updateSnapshot({ title: '', when: '', daysToGo: 0, dayOf: '', url: 'timelines://', empty: true });
  } else {
    const start = parseISO(trip.start_date);
    const length = differenceInCalendarDays(parseISO(trip.end_date || trip.start_date), start) + 1;
    const url = `timelines://circles/${trip.circle}/trips/${trip.id}`;
    // One entry per midnight for the next two weeks, so the count ticks down on its own.
    const entries = Array.from({ length: 14 }, (_, i) => {
      const day = addDays(today, i);
      const toGo = differenceInCalendarDays(start, day);
      const dayN = -toGo + 1;
      return {
        date: day,
        props: {
          title: trip.destination_name?.split(',')[0] || trip.title,
          when: when(trip),
          daysToGo: Math.max(0, toGo),
          dayOf: toGo <= 0 && dayN <= length ? `Day ${dayN} of ${length}` : '',
          url,
          empty: false,
        },
      };
    });
    NextTrip.updateTimeline(entries);

    const live = TripDay.getInstances();
    const on = differenceInCalendarDays(start, today) <= 0;
    if (on) {
      const dayN = differenceInCalendarDays(today, start) + 1;
      const todays = (await getTripBookings(trip.id).catch(() => []))
        .filter((b: { date?: string | null }) => b.date === format(today, 'yyyy-MM-dd'))
        .sort((a: { time?: string | null }, b: { time?: string | null }) => (a.time ?? '').localeCompare(b.time ?? ''));
      const now = format(new Date(), 'HH:mm');
      const next = todays.find((b: { time?: string | null }) => !b.time || b.time.slice(0, 5) >= now);
      const props = {
        title: trip.destination_name?.split(',')[0] || trip.title,
        dayOf: `Day ${dayN} of ${length}`,
        next: next ? `${next.time ? next.time.slice(0, 5) + ' ' : ''}${next.title}` : '',
      };
      if (live.length) await live[0].update(props);
      else TripDay.start(props, url);
    } else {
      for (const a of live) await a.end('immediate');
    }
  }
}
