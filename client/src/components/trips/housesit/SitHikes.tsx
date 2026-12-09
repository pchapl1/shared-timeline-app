// Hikes on a sit (Phillip's picks, Dec 9): Today's hike while the sit is on
// (picked from your list: scheduled today, dogs OK, done before the rain,
// close by, hearted), then the sit's hike list and its running totals.

import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { router } from 'expo-router';
import { Check, ChevronRight, Mountain, Navigation, Plus, Shuffle } from 'lucide-react-native';

import { AppText } from '@/components/ui/AppText';
import { SunsetFill } from '@/components/ui/SunsetFill';
import { IdeaTags } from '@/components/trips/IdeaBits';
import { useHikeStats, useTodaysHike } from '@/hooks/trips/useSits';
import { useTripIdeas } from '@/hooks/trips/useTripPlanning';
import { brand, colors } from '@/theme/colors';
import { tripPageStyles as page } from '@/styles/trips/tripPageStyles';
import { sitStyles as styles } from '@/styles/trips/sitStyles';
import { climbLabel, distanceLabel } from '@/utils/trips/hikeUnits';
import { openDirections } from '@/utils/trips/openPlace';
import { shortTime } from '@/components/trips/ScheduleSheet';

import type { Trip } from '@/types/trip';

type Props = {
  trip: Trip;
  circleId: number;
  live: boolean;
  onAdd: () => void;
};

export function SitHikes({ trip, circleId, live, onAdd }: Props) {
  const [skip, setSkip] = useState<number[]>([]);
  const { data: today } = useTodaysHike(trip.id, skip, live);
  const { data: stats } = useHikeStats(trip.id);
  const { data: ideas = [] } = useTripIdeas(trip.id);
  const hikes = ideas
    .filter((i) => i.category === 'hike')
    .sort((a, b) => Number(!!a.done_at) - Number(!!b.done_at) || b.heart_count - a.heart_count);

  const open = (ideaId: number) =>
    router.push({
      pathname: '/circles/[id]/trips/idea/[ideaId]',
      params: { id: String(circleId), tripId: String(trip.id), ideaId: String(ideaId) },
    });

  const pick = today?.hike;
  const planned = today?.planned ?? [];
  // The tags already say dogs OK; keep the reasons that add something.
  const reasons = (today?.reasons ?? []).filter((r) => !/dogs ok/i.test(r));
  const totals =
    stats && stats.hikes
      ? [
          `${stats.hikes} ${stats.hikes === 1 ? 'hike' : 'hikes'}`,
          distanceLabel(stats.distance_km),
          stats.elevation_m ? climbLabel(stats.elevation_m) : null,
        ]
          .filter(Boolean)
          .join(' · ')
      : null;
  const petLine = stats?.pets?.length
    ? stats.pets.map((p) => `${p.name} came on ${p.hikes}`).join(' · ')
    : null;

  return (
    <>
      {live && planned.length > 1 && (
        <View style={[styles.card, styles.todayCard]}>
          <AppText style={[styles.cardTitle, { color: brand.teal }]}>Today’s hikes · {planned.length}</AppText>
          {planned.map((h, i) => (
            <Pressable
              key={h.id}
              accessibilityRole="button"
              style={[styles.hikeRow, i === 0 && { borderTopWidth: 0 }]}
              onPress={() => open(h.id)}
            >
              <View style={[styles.planNumber, h.done && styles.hikeIconDone]}>
                {h.done ? (
                  <Check size={14} strokeWidth={3} color={colors.onImage} />
                ) : (
                  <AppText style={styles.planNumberText}>{i + 1}</AppText>
                )}
              </View>
              <View style={{ flex: 1 }}>
                <AppText style={[styles.hikeName, h.done && styles.hikeNameDone]} numberOfLines={1}>
                  {h.title}
                </AppText>
                <AppText style={styles.hint} numberOfLines={1}>
                  {[
                    h.done ? 'Hiked' : shortTime(h.time),
                    distanceLabel(h.distance_km),
                    h.dogs_ok ? 'Dogs OK' : h.dogs_ok === false ? 'No dogs' : null,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </AppText>
              </View>
            </Pressable>
          ))}
          {pick?.latitude && pick.longitude ? (
            <Pressable
              accessibilityRole="button"
              style={[styles.bigButton, { marginTop: 12 }]}
              onPress={() =>
                openDirections({ latitude: Number(pick.latitude), longitude: Number(pick.longitude) }, pick.title, 'drive')
              }
            >
              <SunsetFill />
              <Navigation size={16} color={colors.textInverse} />
              <AppText style={[page.addButtonText, { fontSize: 15 }]} numberOfLines={1}> Let’s go: {pick.title}</AppText>
            </Pressable>
          ) : !pick ? (
            <AppText style={[styles.hint, { marginTop: 8 }]}>All done for today. Nice going.</AppText>
          ) : null}
        </View>
      )}

      {live && pick && planned.length < 2 && (
        <View style={[styles.card, styles.todayCard]}>
          <View style={styles.rowBetween}>
            <AppText style={[styles.cardTitle, { marginBottom: 0, color: brand.teal }]}>Today’s hike</AppText>
            {today.left > 0 && (
              <Pressable
                accessibilityRole="button"
                hitSlop={8}
                style={styles.inlineAction}
                onPress={() => setSkip((s) => [...s, pick.id])}
              >
                <Shuffle size={14} color={colors.primary} />
                <AppText style={styles.link}>Another</AppText>
              </Pressable>
            )}
          </View>
          <Pressable accessibilityRole="button" onPress={() => open(pick.id)}>
            <AppText style={styles.todayTitle}>{pick.title}</AppText>
            <IdeaTags idea={{ ...pick, distance_km: pick.distance_km == null ? null : String(pick.distance_km), category: 'hike', price_level: null, needs_booking: false, open_late: false, any_location: false }} />
          </Pressable>
          {reasons.length > 0 && (
            <AppText style={[styles.hint, { marginTop: 6 }]}>{reasons.join(' · ').replace(/^./, (c) => c.toUpperCase())}</AppText>
          )}
          {pick.latitude && pick.longitude && (
            <Pressable
              accessibilityRole="button"
              style={[styles.bigButton, { marginTop: 14 }]}
              onPress={() =>
                openDirections({ latitude: Number(pick.latitude), longitude: Number(pick.longitude) }, pick.title, 'drive')
              }
            >
              <SunsetFill />
              <Navigation size={16} color={colors.textInverse} />
              <AppText style={[page.addButtonText, { fontSize: 15 }]}> Let’s go</AppText>
            </Pressable>
          )}
        </View>
      )}

      <View style={styles.card}>
        <View style={styles.rowBetween}>
          <Pressable
            accessibilityRole="button"
            hitSlop={8}
            style={styles.inlineAction}
            onPress={() => router.push({ pathname: '/hikes/log', params: { tripId: String(trip.id), title: trip.title } })}
          >
            <AppText style={[styles.cardTitle, { marginBottom: 0 }]}>Hikes · Trail log</AppText>
            <ChevronRight size={14} color={colors.textSubtle} />
          </Pressable>
          <Pressable accessibilityRole="button" hitSlop={8} style={styles.inlineAction} onPress={onAdd}>
            <Plus size={14} color={colors.primary} />
            <AppText style={styles.link}>Add a hike</AppText>
          </Pressable>
        </View>
        {totals && (
          <AppText style={styles.hikeTotals}>
            {totals}
            {petLine ? `\n${petLine}` : ''}
          </AppText>
        )}
        {hikes.length === 0 ? (
          <AppText style={[styles.hint, { marginTop: 10 }]}>
            Search a trail, paste an AllTrails or Google Maps link, or type one in. Each morning we’ll pick one that fits the weather.
          </AppText>
        ) : (
          hikes.map((hike, i) => (
            <Pressable
              key={hike.id}
              accessibilityRole="button"
              style={[styles.hikeRow, i === 0 && { borderTopWidth: 0 }]}
              onPress={() => open(hike.id)}
            >
              <View style={[styles.hikeIcon, hike.done_at && styles.hikeIconDone]}>
                <Mountain size={16} strokeWidth={1.8} color={colors.onImage} />
              </View>
              <View style={{ flex: 1 }}>
                <AppText style={[styles.hikeName, hike.done_at && styles.hikeNameDone]} numberOfLines={1}>
                  {hike.title}
                </AppText>
                <AppText style={styles.hint} numberOfLines={1}>
                  {[
                    hike.done_at ? 'Hiked' : null,
                    distanceLabel(hike.distance_km),
                    climbLabel(hike.elevation_m),
                    hike.dogs_ok ? 'Dogs OK' : hike.dogs_ok === false ? 'No dogs' : null,
                  ]
                    .filter(Boolean)
                    .join(' · ') || hike.place_name || 'Tap to add details'}
                </AppText>
              </View>
            </Pressable>
          ))
        )}
      </View>
    </>
  );
}
