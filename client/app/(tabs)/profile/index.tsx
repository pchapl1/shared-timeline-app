// Me: your cover photo and name, your year so far, and tiles for your
// travel, places, One day lists and notifications. Settings sit behind the gear.

import { ScrollView, Pressable, View } from 'react-native';

import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Bell, MapPin, Settings, Sparkles, Stamp } from 'lucide-react-native';

import { AppText } from '@/components/ui/AppText';
import { Avatar, Tile, YearCard } from '@/components/me/MeBits';
import { shownName, useMe } from '@/hooks/me/useMe';
import { usePlacesBeen } from '@/hooks/maps/usePlacesBeen';
import { useSomeday } from '@/hooks/someday/useSomeday';
import { useVisaSummary } from '@/hooks/travel/useVisaSummary';
import { brand, colors } from '@/theme/colors';
import { meStyles as styles } from '@/styles/me/meStyles';
import { SOMEDAY_NAME } from '@/utils/someday/somedayMeta';
import { format, parseISO } from 'date-fns';

function visaLine(v: ReturnType<typeof useVisaSummary>) {
  if (!v.stays.length && !v.passports.length) return 'Track your days';
  if (v.freeMovement) return 'No Schengen limit';
  const s = v.summary;
  return s.over ? `${s.used - 90} days over` : `${s.used} of 90 Schengen days`;
}

export default function MeScreen() {
  const { data: me } = useMe();
  const visas = useVisaSummary();
  const { data: places } = usePlacesBeen('me');
  const { data: oneDay = [] } = useSomeday();
  const open = oneDay.filter((item) => !item.done_at).length;
  const muted = me?.notifications.muted_circles.length ?? 0;

  const since = me ? format(parseISO(me.joined), 'MMM yyyy') : '';
  const line = [
    me?.home_city ? `📍 ${me.home_city}` : null,
    me ? `${me.circle_count} ${me.circle_count === 1 ? 'circle' : 'circles'}` : null,
    since ? `since ${since}` : null,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <View style={styles.cover}>
        {me?.cover_photo ? (
          <Image source={{ uri: me.cover_photo }} style={styles.coverImage} contentFit="cover" />
        ) : (
          <View style={[styles.coverImage, { backgroundColor: colors.sunset[0] }]} />
        )}
        <View style={styles.coverFadeTop} />
        <View style={styles.coverFade1} />
        <View style={styles.coverFade2} />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Settings"
          style={styles.gear}
          onPress={() => router.push('/settings')}
        >
          <Settings size={20} color={colors.onImage} />
        </Pressable>
      </View>

      <View style={styles.who}>
        <Pressable accessibilityRole="button" accessibilityLabel="Edit your profile" onPress={() => router.push('/settings/profile')}>
          <Avatar me={me} />
        </Pressable>
        <View style={{ flex: 1, paddingBottom: 6 }}>
          <AppText style={styles.name} numberOfLines={1}>
            {shownName(me)}
          </AppText>
          <AppText style={styles.meta} numberOfLines={1}>
            {line}
          </AppText>
        </View>
      </View>

      {!!me?.bio && <AppText style={styles.bio}>{me.bio}</AppText>}

      <YearCard />

      <View style={styles.tiles}>
        <Tile icon={Stamp} tint={colors.sunset[0]} title="Visas & days" meta={visaLine(visas)} onPress={() => router.push('/visas')} />
        <Tile
          icon={MapPin}
          tint={colors.primary}
          title="Places"
          meta={places ? `${places.country_count} ${places.country_count === 1 ? 'country' : 'countries'}` : ' '}
          onPress={() => router.push('/places')}
        />
        <Tile
          icon={Sparkles}
          tint={colors.accent}
          title={SOMEDAY_NAME}
          meta={`${open} ${open === 1 ? 'thing' : 'things'} to do`}
          onPress={() => router.push('/me/one-day')}
        />
        <Tile
          icon={Bell}
          tint={brand.blue}
          title="Notifications"
          meta={muted ? `${muted} ${muted === 1 ? 'circle' : 'circles'} muted` : 'All circles on'}
          onPress={() => router.push('/settings/notifications')}
        />
      </View>
    </ScrollView>
  );
}
