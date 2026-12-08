// A trip on the timeline: one big cover-photo card that opens the trip.

import { Pressable, View } from 'react-native';

import { Image } from 'expo-image';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { brand, sunsetGradient } from '@/theme/colors';

import { AppText } from '@/components/ui/AppText';
import { tripChapterCardStyles as styles } from '@/styles/timeline/tripChapterCardStyles';
import { getAbsoluteImageUrl } from '@/utils/images/images';
import { getMemoryImage } from '@/utils/timeline/getMemoryImage';
import { formatTripDates } from '@/utils/trips/tripDates';

import type { Memory } from '@/types/memory';
import type { Trip } from '@/types/trip';

type Props = {
  trip: Trip;
  memories: Memory[];
  circleName?: string;
  onPress: () => void;
};

export function TripChapterCard({ trip, memories, circleName, onPress }: Props) {
  const coverPath =
    memories.map(getMemoryImage).find(Boolean) ?? trip.preview_photos?.[0]?.image;
  const coverUrl = getAbsoluteImageUrl(coverPath);
  const count = trip.memory_count ?? memories.length;

  const details = [
    formatTripDates(trip),
    `${count} ${count === 1 ? 'memory' : 'memories'}`,
    circleName,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Open ${trip.title}`}
      style={styles.card}
      onPress={onPress}
    >
      {coverUrl ? (
        <Image source={{ uri: coverUrl }} style={styles.fill} contentFit="cover" />
      ) : (
        <Svg style={styles.fill} preserveAspectRatio="none" viewBox="0 0 100 100">
          <Defs>
            <LinearGradient id={`chapter-${trip.id}`} x1="0" y1="0" x2="0" y2="1">
              {sunsetGradient.map((s) => <Stop key={s.offset} offset={s.offset} stopColor={s.color} />)}
            </LinearGradient>
          </Defs>
          <Rect width="100" height="100" fill={`url(#chapter-${trip.id})`} />
        </Svg>
      )}

      <Svg style={styles.fill} preserveAspectRatio="none" viewBox="0 0 100 100">
        <Defs>
          <LinearGradient id={`chapterShade-${trip.id}`} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0.4" stopColor={brand.deepNight} stopOpacity="0" />
            <Stop offset="1" stopColor={brand.deepNight} stopOpacity="0.85" />
          </LinearGradient>
        </Defs>
        <Rect width="100" height="100" fill={`url(#chapterShade-${trip.id})`} />
      </Svg>

      <View style={styles.footer}>
        <AppText style={styles.kicker}>{trip.kind === 'gathering' ? 'Gathering' : 'Chapter'}</AppText>
        <AppText style={styles.title} numberOfLines={2}>
          {trip.title}
        </AppText>
        <AppText style={styles.details} numberOfLines={1}>
          {details}
        </AppText>
      </View>
    </Pressable>
  );
}

