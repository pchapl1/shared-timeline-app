import { Pressable, View } from 'react-native';

import { router } from 'expo-router';

import { AppText } from '@/components/ui/AppText';
import { tripCountdownStyles as styles } from '@/styles/timeline/tripCountdownStyles';
import type { Trip } from '@/types/trip';

function startOfDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function parseDate(value: string) {
  const [year, month, day] = value.slice(0, 10).split('-').map(Number);
  return new Date(year, (month ?? 1) - 1, day ?? 1);
}

// The soonest trip that hasn't started yet, with days until it starts.
export function findNextTrip(trips: Trip[], today = new Date()) {
  const start = startOfDay(today).getTime();
  const dayMs = 24 * 60 * 60 * 1000;

  return trips
    .filter((trip) => trip.start_date)
    .map((trip) => ({
      trip,
      days: Math.round((parseDate(trip.start_date).getTime() - start) / dayMs),
    }))
    .filter((item) => item.days > 0)
    .sort((a, b) => a.days - b.days)[0] ?? null;
}

type Props = {
  trip: Trip;
  days: number;
};

export function TripCountdownCard({ trip, days }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${trip.title}, in ${days} days`}
      style={styles.card}
      onPress={() =>
        router.push({
          pathname: '/circles/[id]/trips/[tripId]',
          params: { id: String(trip.circle), tripId: String(trip.id) },
        })
      }
    >
      <View style={styles.text}>
        <AppText style={styles.kicker}>Next chapter</AppText>
        <AppText style={styles.title} numberOfLines={1}>
          {trip.destination_name || trip.title}
        </AppText>
      </View>

      <AppText style={styles.days}>
        {days}
        <AppText style={styles.daysLabel}>{days === 1 ? ' day' : ' days'}</AppText>
      </AppText>
    </Pressable>
  );
}
