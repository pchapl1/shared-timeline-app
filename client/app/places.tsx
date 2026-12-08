// Places we've been: a world map with visited countries lit up, filtered
// by circle or "Just me" (which also counts your Visas & days stays).

import { useState } from 'react';
import { Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { format, parseISO } from 'date-fns';
import { ChevronLeft } from 'lucide-react-native';

import { AppText } from '@/components/ui/AppText';
import { CountryBadge } from '@/components/travel/TravelBits';
import { WorldMap } from '@/components/maps/WorldMap';
import { useCircles } from '@/hooks/circles/useCircles';
import { usePlacesBeen } from '@/hooks/maps/usePlacesBeen';
import { mapExtrasStyles as chips } from '@/styles/maps/mapExtrasStyles';
import { visaStyles as styles } from '@/styles/travel/visaStyles';
import { colors } from '@/theme/colors';
import { countryName } from '@/utils/travel/countries';

type Scope = 'all' | 'me' | number;

export default function PlacesScreen() {
  const params = useLocalSearchParams<{ scope?: string }>();
  const [scope, setScope] = useState<Scope>(params.scope ? Number(params.scope) : 'all');
  const { width } = useWindowDimensions();
  const { data: circles = [] } = useCircles();
  const { data } = usePlacesBeen(scope);
  const visited = new Set((data?.countries ?? []).map((c) => c.code));

  const title =
    scope === 'me' ? 'Places I’ve been' : scope === 'all' ? 'Places we’ve been' : circles.find((c) => c.id === scope)?.name ?? 'Places';

  const scopes: { key: Scope; label: string }[] = [
    { key: 'all', label: 'All circles' },
    ...circles.map((c) => ({ key: c.id as Scope, label: c.name })),
    { key: 'me', label: 'Just me' },
  ];

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={[styles.content, { paddingHorizontal: 0 }]}>
        <View style={[styles.header, { paddingHorizontal: 20 }]}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Back"
            hitSlop={10}
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/map'))}
          >
            <ChevronLeft size={26} color={colors.text} />
          </Pressable>
          <AppText style={styles.heading}>{title}</AppText>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={[chips.chipRow, { paddingHorizontal: 20, marginBottom: 14 }]}
        >
          {scopes.map((s) => {
            const on = s.key === scope;
            return (
              <Pressable
                key={String(s.key)}
                accessibilityRole="button"
                accessibilityState={{ selected: on }}
                onPress={() => setScope(s.key)}
                style={[chips.chip, on && chips.chipOn]}
              >
                <AppText style={[chips.chipText, on && chips.chipTextOn]}>{s.label}</AppText>
              </Pressable>
            );
          })}
        </ScrollView>

        <WorldMap visited={visited} width={width} />

        <View style={{ paddingHorizontal: 20, marginTop: 16 }}>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            {[
              [String(data?.country_count ?? 0), data?.country_count === 1 ? 'country' : 'countries'],
              [String(data?.place_count ?? 0), data?.place_count === 1 ? 'place' : 'places'],
              [`${data?.world_share ?? 0}%`, 'of the world'],
            ].map(([n, t]) => (
              <View key={t} style={[styles.card, { flex: 1, padding: 12 }]}>
                <AppText style={[styles.big, { color: colors.primary }]}>{n}</AppText>
                <AppText style={styles.meta}>{t}</AppText>
              </View>
            ))}
          </View>

          {data?.newest ? (
            <AppText style={[styles.body, { marginBottom: 12 }]}>
              Newest: <AppText style={styles.bold}>{countryName(data.newest.code)}</AppText> ·{' '}
              {format(parseISO(data.newest.date), 'MMM yyyy')}
            </AppText>
          ) : null}

          <View style={styles.card}>
            {(data?.countries ?? []).length === 0 ? (
              <AppText style={styles.body}>No places yet. Memories with a place show up here.</AppText>
            ) : null}
            {(data?.countries ?? []).map((c, i, all) => (
              <View key={c.code} style={[styles.row, i === all.length - 1 && styles.rowLast]}>
                <CountryBadge code={c.code} />
                <View style={styles.rowText}>
                  <AppText style={styles.title}>{countryName(c.code)}</AppText>
                  <AppText style={styles.meta}>
                    {[
                      c.memories ? `${c.memories} ${c.memories === 1 ? 'memory' : 'memories'}` : null,
                      c.days ? `${c.days} ${c.days === 1 ? 'day' : 'days'} from your stays` : null,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </AppText>
                </View>
              </View>
            ))}
          </View>
          {scope === 'me' ? (
            <AppText style={styles.note}>
              Just me counts your own memories and your Visas & days stays. Nobody else sees your stays.
            </AppText>
          ) : null}
        </View>
      </ScrollView>
    </View>
  );
}
