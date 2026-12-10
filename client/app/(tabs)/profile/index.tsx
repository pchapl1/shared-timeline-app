// Me: your cover photo and name, your year so far, and tiles for your
// travel, places, One day lists and notifications. Settings sit behind the gear.

import { useCallback } from 'react';
import { RefreshControl, ScrollView, Pressable, StyleSheet, View } from 'react-native';

import { Photo as Image } from '@/components/ui/Photo';
import { router, useFocusEffect } from 'expo-router';
import { setStatusBarStyle } from 'expo-status-bar';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { Bell, MapPin, Settings, Sparkles, Stamp } from 'lucide-react-native';

import { AppText } from '@/components/ui/AppText';
import { Avatar, Tile, YearCard } from '@/components/me/MeBits';
import { shownName, useMe } from '@/hooks/me/useMe';
import { usePlacesBeen } from '@/hooks/maps/usePlacesBeen';
import { useSomeday } from '@/hooks/someday/useSomeday';
import { useVisaSummary } from '@/hooks/travel/useVisaSummary';
import { useAppTheme } from '@/context/ThemeContext';
import { brand, colors, sunsetGradient } from '@/theme/colors';
import { meStyles as styles } from '@/styles/me/meStyles';
import { SOMEDAY_NAME } from '@/utils/someday/somedayMeta';
import { format, parseISO } from 'date-fns';
import { usePullToRefresh } from '@/components/ui/loading';

function visaLine(v: ReturnType<typeof useVisaSummary>) {
  if (!v.stays.length && !v.passports.length) return 'Track your days';
  if (v.freeMovement) return 'No Schengen limit';
  const s = v.summary;
  return s.over ? `${s.used - 90} days over` : `${s.used} of 90 Schengen days`;
}

// The cover: your photo, or the brand sunset, with one smooth shade top and
// bottom so the gear and your name read on it.
function CoverFill({ photo }: { photo?: string | null }) {
  return (
    <>
      {photo ? (
        <Image source={{ uri: photo }} style={StyleSheet.absoluteFill} contentFit="cover" />
      ) : (
        <Svg style={StyleSheet.absoluteFill} preserveAspectRatio="none" viewBox="0 0 100 100">
          <Defs>
            <LinearGradient id="meCoverSunset" x1="0" y1="0" x2="0" y2="1">
              {sunsetGradient.map((s) => <Stop key={s.offset} offset={s.offset} stopColor={s.color} />)}
            </LinearGradient>
          </Defs>
          <Rect width="100" height="100" fill="url(#meCoverSunset)" />
        </Svg>
      )}
      <Svg style={StyleSheet.absoluteFill} preserveAspectRatio="none" viewBox="0 0 100 100" pointerEvents="none">
        <Defs>
          <LinearGradient id="meCoverShade" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={brand.night} stopOpacity={0.45} />
            <Stop offset="0.35" stopColor={brand.night} stopOpacity={0} />
            <Stop offset="0.7" stopColor={brand.night} stopOpacity={0} />
            <Stop offset="1" stopColor={brand.night} stopOpacity={0.35} />
          </LinearGradient>
        </Defs>
        <Rect width="100" height="100" fill="url(#meCoverShade)" />
      </Svg>
    </>
  );
}

export default function MeScreen() {
  const pull = usePullToRefresh();
  const { scheme } = useAppTheme();
  // Light status bar text over the cover; back to normal on other tabs.
  useFocusEffect(
    useCallback(() => {
      setStatusBarStyle('light');
      return () => setStatusBarStyle(scheme === 'light' ? 'dark' : 'light');
    }, [scheme]),
  );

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
    <ScrollView style={styles.screen} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false} refreshControl={<RefreshControl {...pull} tintColor={colors.primary} />}>
      <View style={styles.cover}>
        <CoverFill photo={me?.cover_photo} />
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
        {/* Starts below the cover (the avatar overlaps it by 40). */}
        <View style={{ flex: 1, paddingTop: 48 }}>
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
