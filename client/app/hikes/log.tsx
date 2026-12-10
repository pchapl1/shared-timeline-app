// Trail log (Phillip's pick, Dec 9): every hike for a year (from Your year)
// or a sit (from its Hikes card). Big numbers, fun comparisons, hikes by
// month, trail buddies, and the hikes themselves.

import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';

import { router, useLocalSearchParams } from 'expo-router';
import { format, parseISO } from 'date-fns';
import { Mountain } from 'lucide-react-native';

import { AppText } from '@/components/ui/AppText';
import { BackLink } from '@/components/me/PageBits';
import { useMyYear } from '@/hooks/me/useMe';
import { useHikeStats } from '@/hooks/trips/useSits';
import { colors } from "@/theme/colors";
import { meStyles as styles } from '@/styles/me/meStyles';
import { trailLogStyles as t } from '@/styles/trips/trailLogStyles';
import { climbFact, distanceFact, petFact, timeFact } from '@/utils/trips/hikeFacts';
import { climbLabel, distanceLabel, durationLabel } from '@/utils/trips/hikeUnits';
import { SkeletonList } from '@/components/ui/loading';

const MONTHS = 'JFMAMJJASOND'.split('');

export default function TrailLogScreen() {
  const params = useLocalSearchParams<{ year?: string; tripId?: string; title?: string }>();
  const tripId = params.tripId ? Number(params.tripId) : 0;
  const year = params.year ? Number(params.year) : new Date().getFullYear();
  const yearQuery = useMyYear(year);
  // Repeat sits: this visit, or every visit to the same home.
  const [scope, setScope] = useState<'sit' | 'home'>('sit');
  const tripQuery = useHikeStats(tripId, scope);
  const stats = tripId ? tripQuery.data : yearQuery.data?.hikes;
  const loading = tripId ? tripQuery.isLoading : yearQuery.isLoading;

  const tiles = stats
    ? [
        [String(stats.hikes), stats.hikes === 1 ? 'hike' : 'hikes'],
        [distanceLabel(stats.distance_km) ?? '0', 'walked'],
        [climbLabel(stats.elevation_m)?.replace('↑ ', '') ?? '0', 'climbed'],
        [durationLabel(stats.duration_min) ?? '0', 'on the trail'],
      ]
    : [];
  const facts = stats
    ? [
        climbFact(stats.elevation_m),
        distanceFact(stats.distance_km),
        stats.best_streak && stats.best_streak > 1 ? `🔥 Best streak: ${stats.best_streak} days in a row.` : null,
        timeFact(stats.duration_min ?? 0),
        stats.pets[0] ? petFact(stats.pets[0].name, stats.pets[0].distance_km ?? 0) : null,
      ].filter(Boolean)
    : [];
  // The year shows months; a sit shows weeks from its first day, however long it runs.
  const bars = tripId
    ? (stats?.by_week ?? []).map((w, i) => ({ ...w, label: `W${i + 1}` }))
    : (stats?.by_month ?? []).map((m, i) => ({ ...m, label: MONTHS[i] }));
  const most = Math.max(1, ...bars.map((m) => m.hikes));
  const visits = stats?.home_visits ?? 1;

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.pageContent}>
      <BackLink label={tripId ? 'Sit' : `Your ${year}`} />
      <AppText style={styles.kicker}>TRAIL LOG</AppText>
      <AppText style={styles.bigNumber}>{tripId ? params.title || 'This sit' : year}</AppText>

      {tripId > 0 && visits > 1 && (
        <View style={t.switch}>
          {(
            [
              ['sit', 'This sit'],
              ['home', `All ${visits} visits`],
            ] as const
          ).map(([key, label]) => (
            <Pressable
              key={key}
              accessibilityRole="button"
              accessibilityState={{ selected: scope === key }}
              style={[t.switchItem, scope === key && t.switchItemOn]}
              onPress={() => setScope(key)}
            >
              <AppText style={[t.switchText, scope === key && t.switchTextOn]}>{label}</AppText>
            </Pressable>
          ))}
        </View>
      )}

      {loading && <SkeletonList variant="rows" style={{ marginTop: 12 }} />}
      {stats && stats.hikes === 0 && (
        <AppText style={[styles.body, { marginTop: 12 }]}>
          No hikes ticked off yet. Tap “We hiked it” on a hike and it lands here.
        </AppText>
      )}

      {stats && stats.hikes > 0 && (
        <>
          <View style={styles.statGrid}>
            {tiles.map(([n, label]) => (
              <View key={label} style={styles.stat}>
                <AppText style={t.tileNumber} numberOfLines={1} adjustsFontSizeToFit>
                  {n}
                </AppText>
                <AppText style={styles.statLabel}>{label}</AppText>
              </View>
            ))}
          </View>

          {facts.length > 0 && (
            <View style={t.funCard}>
              {facts.map((f) => (
                <AppText key={f} style={t.fun}>
                  {f}
                </AppText>
              ))}
            </View>
          )}

          {scope === 'home' && stats.visits ? (
            <View style={[styles.card, { marginHorizontal: 0 }]}>
              <AppText style={t.label}>Visits</AppText>
              {stats.visits.map((v) => (
                <View key={v.id} style={t.petRow}>
                  <AppText style={styles.body}>
                    {format(parseISO(v.start_date), 'MMM yyyy')}
                  </AppText>
                  <AppText style={styles.note}>
                    {v.hikes} {v.hikes === 1 ? 'hike' : 'hikes'}
                    {v.distance_km ? ` · ${distanceLabel(v.distance_km)}` : ''}
                  </AppText>
                </View>
              ))}
            </View>
          ) : bars.length > 1 ? (
            <View style={[styles.card, { marginHorizontal: 0 }]}>
              <AppText style={t.label}>{tripId ? 'Hikes by week' : 'Hikes by month'}</AppText>
              <View style={t.bars}>
                {bars.map((m, i) => (
                  <View key={i} style={t.barCol}>
                    <View style={t.barTrack}>
                      <View style={[t.bar, { height: `${(m.hikes / most) * 100}%` }, !m.hikes && t.barEmpty]} />
                    </View>
                    <AppText style={t.barLabel}>{m.label}</AppText>
                  </View>
                ))}
              </View>
            </View>
          ) : null}

          <View style={[styles.card, { marginHorizontal: 0 }]}>
            {!!stats.longest && (
              <AppText style={styles.body}>
                Longest: <AppText style={[styles.body, { color: colors.primary }]}>{stats.longest.title}</AppText>,{' '}
                {distanceLabel(stats.longest.distance_km)}
              </AppText>
            )}
            {!!stats.biggest_climb && (
              <AppText style={styles.body}>
                Biggest climb: <AppText style={[styles.body, { color: colors.primary }]}>{stats.biggest_climb.title}</AppText>,{' '}
                {climbLabel(stats.biggest_climb.elevation_m)}
              </AppText>
            )}
            {stats.pets.length > 0 && (
              <>
                <AppText style={[t.label, { marginTop: 12 }]}>Trail buddies</AppText>
                {stats.pets.map((p) => (
                  <View key={p.name} style={t.petRow}>
                    <AppText style={styles.body}>{p.name}</AppText>
                    <AppText style={styles.note}>
                      {p.hikes} {p.hikes === 1 ? 'hike' : 'hikes'}
                      {p.distance_km ? ` · ${distanceLabel(p.distance_km)}` : ''}
                    </AppText>
                  </View>
                ))}
              </>
            )}
          </View>

          <View style={[styles.card, { marginHorizontal: 0 }]}>
            <AppText style={t.label}>The hikes</AppText>
            {(stats.list ?? []).map((h, i) => (
              <Pressable
                key={h.id}
                accessibilityRole="button"
                style={[t.hikeRow, i === 0 && { borderTopWidth: 0 }]}
                onPress={() =>
                  h.memory
                    ? router.push({ pathname: '/circles/[id]/memories/[memoryId]', params: { id: String(h.circle), memoryId: String(h.memory) } })
                    : router.push({ pathname: '/circles/[id]/trips/idea/[ideaId]', params: { id: String(h.circle), tripId: String(h.trip), ideaId: String(h.id) } })
                }
              >
                <View style={t.hikeIcon}>
                  <Mountain size={15} strokeWidth={1.8} color={colors.onImage} />
                </View>
                <View style={{ flex: 1 }}>
                  <AppText style={t.hikeName} numberOfLines={1}>{h.title}</AppText>
                  <AppText style={styles.note} numberOfLines={1}>
                    {[format(parseISO(h.date), 'MMM d'), distanceLabel(h.distance_km), climbLabel(h.elevation_m), h.pets.join(' & ') || null]
                      .filter(Boolean)
                      .join(' · ')}
                  </AppText>
                </View>
                {h.memory ? <AppText style={t.memoryTag}>Memory</AppText> : null}
              </Pressable>
            ))}
          </View>
        </>
      )}
    </ScrollView>
  );
}

