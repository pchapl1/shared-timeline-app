// Top of the trip page: a big countdown before the trip, "Day x of y"
// during it, and the cover photo once it has become a memory.

import { Pressable, View } from 'react-native';

import { Image } from 'expo-image';
import { ChevronLeft, Ellipsis } from 'lucide-react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { differenceInCalendarDays, parseISO } from 'date-fns';

import { AppText } from '@/components/ui/AppText';
import { colors } from '@/theme/colors';
import { tripPageStyles as styles } from '@/styles/trips/tripPageStyles';
import { getAbsoluteImageUrl } from '@/utils/images/images';
import {
  daysUntilTrip,
  formatTripDates,
  tripPhase,
} from '@/utils/trips/tripDates';

import type { Trip } from '@/types/trip';

type Props = {
  trip: Trip;
  ideaCount: number;
  bookingCount: number;
  onBack: () => void;
  onMore: () => void;
  // Replaces the idea/booking counts (gatherings show RSVPs instead).
  pills?: string[];
};

function SunsetFill() {
  return (
    <Svg style={styles.headerFill} preserveAspectRatio="none" viewBox="0 0 100 100">
      <Defs>
        <LinearGradient id="tripSunset" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#5F3AA0" />
          <Stop offset="0.6" stopColor="#C24C89" />
          <Stop offset="1" stopColor="#FD6D2D" />
        </LinearGradient>
      </Defs>
      <Rect width="100" height="100" fill="url(#tripSunset)" />
    </Svg>
  );
}

function PhotoShade() {
  return (
    <Svg style={styles.headerFill} preserveAspectRatio="none" viewBox="0 0 100 100">
      <Defs>
        <LinearGradient id="tripShade" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0.35" stopColor={colors.background} stopOpacity="0" />
          <Stop offset="1" stopColor={colors.background} stopOpacity="1" />
        </LinearGradient>
      </Defs>
      <Rect width="100" height="100" fill="url(#tripShade)" />
    </Svg>
  );
}

export function TripHeader({ trip, ideaCount, bookingCount, onBack, onMore, pills: customPills }: Props) {
  const phase = tripPhase(trip);
  const dates = formatTripDates(trip);
  const place = trip.destination_name ? ` · ${trip.destination_name}` : '';
  const coverUrl = getAbsoluteImageUrl(trip.preview_photos?.[0]?.image);
  const memoryCount = trip.memory_count ?? 0;

  const pills = customPills ?? [
    `${ideaCount} ${ideaCount === 1 ? 'idea' : 'ideas'}`,
    `${bookingCount} booked`,
  ];

  let body;

  if (phase === 'upcoming') {
    const days = daysUntilTrip(trip);
    body = (
      <>
        <AppText style={styles.headerKicker}>
          {trip.title} · {dates}
        </AppText>
        <View style={styles.countdownRow}>
          <AppText style={styles.countdownNumber}>{days}</AppText>
          <AppText style={styles.countdownUnit}>
            {days === 1 ? 'day to go' : 'days to go'}
          </AppText>
        </View>
      </>
    );
  } else if (phase === 'during') {
    const day = differenceInCalendarDays(new Date(), parseISO(trip.start_date)) + 1;
    const total = trip.end_date
      ? differenceInCalendarDays(parseISO(trip.end_date), parseISO(trip.start_date)) + 1
      : null;
    body = (
      <>
        <AppText style={styles.headerKicker}>{trip.title}{place}</AppText>
        <View style={styles.countdownRow}>
          <AppText style={styles.countdownNumber}>Day {day}</AppText>
          {total ? <AppText style={styles.countdownUnit}>of {total}</AppText> : null}
        </View>
      </>
    );
  } else {
    body = (
      <>
        <AppText style={styles.headerTitle}>{trip.title}</AppText>
        <AppText style={styles.headerMeta}>
          {dates}{place}
        </AppText>
      </>
    );
    if (!customPills) {
      pills.splice(0, pills.length, `${memoryCount} ${memoryCount === 1 ? 'memory' : 'memories'}`);
    }
  }

  return (
    <View style={styles.header}>
      {phase === 'past' && coverUrl ? (
        <>
          <Image source={{ uri: coverUrl }} style={styles.headerFill} contentFit="cover" />
          <PhotoShade />
        </>
      ) : (
        <SunsetFill />
      )}

      <View style={styles.headerTopRow}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Back"
          style={styles.roundButton}
          onPress={onBack}
        >
          <ChevronLeft size={22} strokeWidth={2} color={colors.onImage} />
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Trip options"
          style={styles.roundButton}
          onPress={onMore}
        >
          <Ellipsis size={22} strokeWidth={2} color={colors.onImage} />
        </Pressable>
      </View>

      {body}

      <View style={styles.pillRow}>
        {pills.map((pill) => (
          <View key={pill} style={styles.pill}>
            <AppText style={styles.pillText}>{pill}</AppText>
          </View>
        ))}
      </View>
    </View>
  );
}
