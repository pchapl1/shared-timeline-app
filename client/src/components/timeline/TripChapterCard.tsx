// A trip on the timeline: one big cover-photo card that opens the trip.

import { Pressable, View } from 'react-native';

import { Photo as Image } from '@/components/ui/Photo';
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
  const sit = trip.kind === 'housesit';
  const pets = sit ? trip.pets ?? [] : [];
  const coverPath =
    memories.map(getMemoryImage).find(Boolean) ??
    trip.preview_photos?.[0]?.image ??
    (sit ? pets.find((p) => p.photo)?.photo ?? trip.sit_photos?.[0]?.image : null);
  const coverUrl = getAbsoluteImageUrl(coverPath);
  const count = trip.memory_count ?? memories.length;

  // A sit's chapter is about the pets (Phillip's pick).
  const petLine = pets.length
    ? `with ${pets.length > 1 ? `${pets.slice(0, -1).map((p) => p.name).join(', ')} & ${pets[pets.length - 1].name}` : pets[0].name}`
    : null;
  const details = [
    formatTripDates(trip),
    petLine,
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
        <AppText style={styles.kicker}>{trip.kind === 'gathering' ? 'Gathering' : sit ? 'House-sit' : 'Chapter'}</AppText>
        <AppText style={styles.title} numberOfLines={2}>
          {trip.title}
        </AppText>
        <AppText style={styles.details} numberOfLines={sit ? 2 : 1}>
          {details}
        </AppText>
        {pets.some((p) => p.photo) ? (
          <View style={{ flexDirection: 'row', marginTop: 8 }}>
            {pets.filter((p) => p.photo).slice(0, 5).map((p, i) => (
              <Image
                key={p.id}
                source={{ uri: getAbsoluteImageUrl(p.photo) ?? undefined }}
                style={{ width: 34, height: 34, borderRadius: 17, borderWidth: 2, borderColor: brand.white, marginLeft: i ? -8 : 0 }}
                contentFit="cover"
              />
            ))}
          </View>
        ) : null}
      </View>
    </Pressable>
  );
}

