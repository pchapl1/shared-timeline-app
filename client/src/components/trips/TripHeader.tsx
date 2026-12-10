// Top of the trip page: a big countdown before the trip, "Day x of y"
// during it, and the cover photo once it has become a memory.

import { Pressable, View } from 'react-native';

import { Photo as Image } from '@/components/ui/Photo';
import { ChevronLeft, Ellipsis, Plus } from 'lucide-react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { differenceInCalendarDays, parseISO } from 'date-fns';

import { AppText } from '@/components/ui/AppText';
import { brand, colors, sunsetGradient } from '@/theme/colors';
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
  ideaCount?: number;
  bookingCount?: number;
  onBack: () => void;
  onMore: () => void;
  // The page's round + (what you can add to this trip).
  onAdd?: () => void;
  // Gatherings show RSVPs here.
  pills?: string[];
  // A photo to use when the trip has none of its own yet (the circle's
  // latest memory), so the header is a real picture, not a template.
  fallbackPhoto?: string | null;
};

function SunsetFill() {
  return (
    <Svg style={styles.headerFill} preserveAspectRatio="none" viewBox="0 0 100 100">
      <Defs>
        <LinearGradient id="tripSunset" x1="0" y1="0" x2="0" y2="1">
          {sunsetGradient.map((s) => <Stop key={s.offset} offset={s.offset} stopColor={s.color} />)}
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
          <Stop offset="0.3" stopColor={brand.night} stopOpacity="0" />
          <Stop offset="1" stopColor={brand.night} stopOpacity="0.82" />
        </LinearGradient>
      </Defs>
      <Rect width="100" height="100" fill="url(#tripShade)" />
    </Svg>
  );
}

export function TripHeader({ trip, onBack, onMore, onAdd, pills, fallbackPhoto }: Props) {
  const phase = tripPhase(trip);
  const dates = formatTripDates(trip);
  const place = trip.destination_name ? ` · ${trip.destination_name}` : '';
  const coverUrl = getAbsoluteImageUrl(trip.preview_photos?.[0]?.image) || fallbackPhoto || null;
  const memoryCount = trip.memory_count ?? 0;

  let badge: { number: string; label: string } | null = null;
  if (phase === 'upcoming') {
    const days = daysUntilTrip(trip);
    badge = { number: String(days), label: days === 1 ? 'day to go' : 'days to go' };
  } else if (phase === 'during') {
    const day = differenceInCalendarDays(new Date(), parseISO(trip.start_date)) + 1;
    const total = trip.end_date
      ? differenceInCalendarDays(parseISO(trip.end_date), parseISO(trip.start_date)) + 1
      : null;
    badge = { number: `Day ${day}`, label: total ? `of ${total}` : 'today' };
  } else if (memoryCount > 0) {
    badge = { number: String(memoryCount), label: memoryCount === 1 ? 'memory' : 'memories' };
  }

  return (
    <View style={styles.header}>
      {coverUrl ? (
        <Image source={{ uri: coverUrl }} style={styles.headerFill} contentFit="cover" />
      ) : (
        <SunsetFill />
      )}
      <PhotoShade />

      <View style={styles.headerTopRow}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Back"
          style={styles.roundButton}
          onPress={onBack}
        >
          <ChevronLeft size={22} strokeWidth={2} color={brand.white} />
        </Pressable>

        <View style={{ flexDirection: 'row', gap: 10 }}>
          {onAdd ? (
            <Pressable accessibilityRole="button" accessibilityLabel="Add to this trip" style={styles.roundButton} onPress={onAdd}>
              <Plus size={22} strokeWidth={2} color={brand.white} />
            </Pressable>
          ) : null}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Trip options"
            style={styles.roundButton}
            onPress={onMore}
          >
            <Ellipsis size={22} strokeWidth={2} color={brand.white} />
          </Pressable>
        </View>
      </View>

      <View style={styles.headerBottom}>
        <View style={{ flex: 1 }}>
          <AppText style={styles.headerKicker} numberOfLines={1}>
            {pills?.length ? pills.join(' · ') : `${dates}${place}`}
          </AppText>
          <AppText style={styles.headerTitle} numberOfLines={2}>{trip.title}</AppText>
        </View>
        {badge ? (
          <View style={styles.badge}>
            <AppText style={styles.badgeNumber}>{badge.number}</AppText>
            <AppText style={styles.badgeLabel}>{badge.label}</AppText>
          </View>
        ) : null}
      </View>
    </View>
  );
}
