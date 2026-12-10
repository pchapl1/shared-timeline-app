// Your year: the numbers, the places and a wall of photos. Swipe back a
// year to see the one before.

import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { shareWithFamily } from '@/utils/sharing/shareWithFamily';

import { Photo as Image } from '@/components/ui/Photo';
import { router } from 'expo-router';
import { ChevronLeft, ChevronRight, Mountain } from 'lucide-react-native';

import { AppText } from '@/components/ui/AppText';
import { monthName, yearHeadline } from '@/components/me/MeBits';
import { BackLink } from '@/components/me/PageBits';
import { YearWeather } from '@/components/weather/YearWeather';
import { useMyYear } from '@/hooks/me/useMe';
import { brand, colors } from '@/theme/colors';
import { climbLabel, distanceLabel } from '@/utils/trips/hikeUnits';
import { meStyles as styles } from '@/styles/me/meStyles';
import { countryName } from '@/utils/travel/countries';
import { SkeletonList } from '@/components/ui/loading';

export default function YearScreen() {
  const now = new Date().getFullYear();
  const [year, setYear] = useState(now);
  const { data, isLoading } = useMyYear(year);

  const stats = data
    ? [
        [data.memories, data.memories === 1 ? 'memory' : 'memories'],
        [data.trips, data.trips === 1 ? 'trip' : 'trips'],
        [data.country_count, data.country_count === 1 ? 'country' : 'countries'],
        [data.places, data.places === 1 ? 'place' : 'places'],
      ]
    : [];

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.pageContent}>
      <BackLink label="Me" />
      <AppText style={styles.bigNumber}>Your {year}</AppText>

      {/* Year switcher: a pill with the year before and after, so it doesn't read as a second back arrow. */}
      <View style={styles.yearSwitch}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Show ${year - 1}`}
          hitSlop={8}
          style={styles.yearSwitchSide}
          onPress={() => setYear(year - 1)}
        >
          <ChevronLeft size={16} color={colors.textMuted} />
          <AppText style={styles.yearSwitchText}>{year - 1}</AppText>
        </Pressable>
        {year < now && (
          <>
            <View style={styles.yearSwitchDivider} />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Show ${year + 1}`}
              hitSlop={8}
              style={styles.yearSwitchSide}
              onPress={() => setYear(year + 1)}
            >
              <AppText style={styles.yearSwitchText}>{year + 1}</AppText>
              <ChevronRight size={16} color={colors.textMuted} />
            </Pressable>
          </>
        )}
      </View>

      {isLoading && <SkeletonList variant="cards" style={{ marginTop: 12 }} />}

      {data && data.memories > 0 && (
        <AppText
          accessibilityRole="button"
          style={[styles.link, { textAlign: 'center', marginBottom: 8 }]}
          onPress={() => shareWithFamily({ kind: 'year', year }, `My ${year}`)}
        >
          Share your {year} with family ›
        </AppText>
      )}

      {data && (
        <>
          <AppText style={[styles.yearTitle, { textAlign: 'center', fontSize: 24 }]}>
            {data.memories ? yearHeadline(data) : 'No memories this year yet'}
          </AppText>

          <View style={styles.statGrid}>
            {stats.map(([n, label]) => (
              <View key={String(label)} style={styles.stat}>
                <AppText style={styles.statNumber}>{n}</AppText>
                <AppText style={styles.statLabel}>{label}</AppText>
              </View>
            ))}
          </View>

          {(data.most_visited || data.longest_trip || data.busiest_month || data.countries.length > 0) && (
          <View style={[styles.card, { marginHorizontal: 0 }]}>
            {!!data.most_visited && (
              <AppText style={styles.body}>
                Most visited: <AppText style={[styles.body, { color: colors.primary }]}>{data.most_visited.name}</AppText>{' '}
                ({data.most_visited.memories} memories)
              </AppText>
            )}
            {!!data.longest_trip && (
              <AppText style={styles.body}>
                Longest trip: <AppText style={[styles.body, { color: colors.primary }]}>{data.longest_trip.title}</AppText>,{' '}
                {data.longest_trip.days} days
              </AppText>
            )}
            {!!data.busiest_month && <AppText style={styles.body}>Busiest month: {monthName(data.busiest_month)}</AppText>}
            {data.new_countries.length > 0 && (
              <AppText style={styles.body}>First time in: {data.new_countries.map(countryName).join(', ')}</AppText>
            )}
            {data.countries.length > 0 && (
              <AppText style={[styles.note, { marginTop: 10 }]}>
                {data.countries.map(countryName).join(' · ')}
              </AppText>
            )}
          </View>
          )}

          {!!data.hikes?.hikes && (
            <Pressable
              accessibilityRole="button"
              accessibilityHint="Opens your trail log"
              style={[styles.card, { marginHorizontal: 0, marginTop: 16 }]}
              onPress={() => router.push({ pathname: '/hikes/log', params: { year: String(year) } })}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                <Mountain size={18} strokeWidth={1.8} color={brand.teal} />
                <AppText style={styles.body}>
                  {data.hikes.hikes} {data.hikes.hikes === 1 ? 'hike' : 'hikes'} ·{' '}
                  {distanceLabel(data.hikes.distance_km)}
                  {data.hikes.elevation_m ? ` · ${climbLabel(data.hikes.elevation_m)}` : ''}
                </AppText>
              </View>
              {!!data.hikes.longest && (
                <AppText style={styles.body}>
                  Longest: <AppText style={[styles.body, { color: colors.primary }]}>{data.hikes.longest.title}</AppText>,{' '}
                  {distanceLabel(data.hikes.longest.distance_km)}
                </AppText>
              )}
              {data.hikes.pets.length > 0 && (
                <AppText style={[styles.note, { marginTop: 6 }]}>
                  Trail buddies: {data.hikes.pets.map((p) => `${p.name} (${p.hikes})`).join(' · ')}
                </AppText>
              )}
              <AppText style={styles.link}>Trail log ›</AppText>
            </Pressable>
          )}

          <YearWeather year={year} style={{ marginTop: 16, marginBottom: 8 }} />

          <View style={styles.photoWall}>
            {data.photos.map((photo) => (
              <Pressable
                key={photo.url}
                accessibilityRole="imagebutton"
                style={styles.wallPhoto}
                onPress={() =>
                  router.push({
                    pathname: '/circles/[id]/memories/[memoryId]',
                    params: { id: String(photo.circle), memoryId: String(photo.memory) },
                  })
                }
              >
                <Image source={{ uri: photo.url }} style={{ flex: 1 }} contentFit="cover" />
              </Pressable>
            ))}
          </View>
        </>
      )}
    </ScrollView>
  );
}
