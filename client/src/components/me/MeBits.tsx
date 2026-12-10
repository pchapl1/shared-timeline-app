// Pieces of the Me tab: your photo, the "Your 2026" card and the tiles.

import { Pressable, View } from 'react-native';

import { Photo as Image } from '@/components/ui/Photo';
import { router } from 'expo-router';
import type { LucideIcon } from 'lucide-react-native';

import { AppText } from '@/components/ui/AppText';
import { useMyYear } from '@/hooks/me/useMe';
import { colors } from '@/theme/colors';
import { meStyles as styles } from '@/styles/me/meStyles';
import { countryName } from '@/utils/travel/countries';

import type { Me } from '@/types/me';

export function Avatar({ me, size = 96 }: { me?: Me | null; size?: number }) {
  const letter = (me?.display_name || me?.username || '?').slice(0, 1).toUpperCase();
  return (
    <View style={[styles.avatar, { width: size, height: size, borderRadius: size / 2 }]}>
      {me?.photo_url ? (
        <Image source={{ uri: me.photo_url }} style={styles.avatarImage} contentFit="cover" />
      ) : (
        <AppText style={[styles.avatarLetter, { fontSize: size * 0.42 }]}>{letter}</AppText>
      )}
    </View>
  );
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export function yearHeadline(y: { country_count: number; trips: number; memories: number }) {
  const parts = [
    y.country_count ? `${y.country_count} ${y.country_count === 1 ? 'country' : 'countries'}` : null,
    y.trips ? `${y.trips} ${y.trips === 1 ? 'trip' : 'trips'}` : null,
    `${y.memories} ${y.memories === 1 ? 'memory' : 'memories'}`,
  ].filter(Boolean);
  return parts.length > 1 ? `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}` : parts[0];
}

export function monthName(month: number | null) {
  return month ? MONTHS[month - 1] : null;
}

export function YearCard() {
  const year = new Date().getFullYear();
  const { data } = useMyYear(year);
  if (!data) return null;

  const facts = [
    data.most_visited ? `Most visited: ${data.most_visited.name}` : null,
    data.longest_trip ? `Longest trip: ${data.longest_trip.title}, ${data.longest_trip.days} days` : null,
    data.new_countries.length
      ? `New: ${data.new_countries.slice(0, 2).map(countryName).join(', ')}${data.new_countries.length > 2 ? '…' : ''}`
      : null,
  ].filter(Boolean);

  return (
    <Pressable accessibilityRole="button" style={styles.card} onPress={() => router.push('/me/year')}>
      <AppText style={styles.kicker}>YOUR {year}</AppText>
      <AppText style={styles.yearTitle}>
        {data.memories ? yearHeadline(data) : 'Your year starts with your first memory'}
      </AppText>
      {data.photos.length > 0 && (
        <View style={styles.yearPhotos}>
          {data.photos.slice(0, 3).map((photo) => (
            <View key={photo.url} style={styles.yearPhoto}>
              <Image source={{ uri: photo.url }} style={{ flex: 1 }} contentFit="cover" />
            </View>
          ))}
        </View>
      )}
      {facts.length > 0 && <AppText style={styles.yearLine}>{facts.join(' · ')}</AppText>}
      <AppText style={styles.link}>See your year ›</AppText>
    </Pressable>
  );
}

export function Tile({
  icon: Icon,
  tint,
  title,
  meta,
  onPress,
}: {
  icon: LucideIcon;
  tint: string;
  title: string;
  meta: string;
  onPress: () => void;
}) {
  return (
    <Pressable accessibilityRole="button" style={styles.tile} onPress={onPress}>
      <View style={[styles.tileIcon, { backgroundColor: tint }]}>
        <Icon size={20} strokeWidth={1.8} color={colors.onImage} />
      </View>
      <View>
        <AppText style={styles.tileTitle}>{title}</AppText>
        <AppText style={styles.tileMeta} numberOfLines={1}>
          {meta}
        </AppText>
      </View>
    </Pressable>
  );
}
