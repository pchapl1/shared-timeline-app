// Top of the map: one filter pill (which circle, which layers) that opens a
// sheet, a search button, and the "14 countries" pill for the World view.
// Filters change rarely, so they live behind the pill and the map stays
// the star (Phillip, Dec 8 screen check).

import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { Check, ChevronDown, Search, SlidersHorizontal } from 'lucide-react-native';

import { AppText } from '@/components/ui/AppText';
import { Sheet } from '@/components/trips/TripAddSheets';
import { useCircles } from '@/hooks/circles/useCircles';
import { usePlacesBeen } from '@/hooks/maps/usePlacesBeen';
import type { MapLayers } from '@/hooks/maps/useSharedMapData';
import { colors } from '@/theme/colors';
import { mapExtrasStyles as styles } from '@/styles/maps/mapExtrasStyles';

import { SOMEDAY_NAME } from '@/utils/someday/somedayMeta';
import { circleColor } from './MapPins';

const LAYER_LABELS: [keyof MapLayers, string][] = [
  ['memories', 'Memories'],
  ['plans', 'Plans'],
  ['someday', SOMEDAY_NAME],
];

function Row({ label, on, onPress, dot }: { label: string; on: boolean; onPress: () => void; dot?: string }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: on }}
      onPress={onPress}
      style={styles.filterRow}
    >
      {dot ? <View style={[styles.filterDot, { backgroundColor: dot }]} /> : null}
      <AppText style={[styles.filterRowText, on && styles.filterRowTextOn]}>{label}</AppText>
      {on ? <Check size={18} strokeWidth={2.4} color={colors.primary} /> : null}
    </Pressable>
  );
}

export function MapTopBar({
  circleId, onCircle, layers, onLayers, onSearch,
}: {
  circleId: number | null;
  onCircle: (id: number | null) => void;
  layers: MapLayers;
  onLayers: (l: MapLayers) => void;
  onSearch: () => void;
}) {
  const { data: circles = [] } = useCircles();
  const { data: been } = usePlacesBeen(circleId ?? 'all');
  const [open, setOpen] = useState(false);

  const circleName = circleId === null ? 'All circles' : circles.find((c) => c.id === circleId)?.name ?? 'Circle';
  const shown = LAYER_LABELS.filter(([k]) => layers[k]).map(([, l]) => l);
  const layerLabel =
    shown.length === LAYER_LABELS.length ? 'Everything' : shown.length ? shown.join(', ') : 'Nothing';
  const ids = circles.map((c) => c.id);

  return (
    <View style={styles.top} pointerEvents="box-none">
      <View style={styles.topRow}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Showing ${circleName}, ${layerLabel}. Change`}
          style={styles.filterPill}
          onPress={() => setOpen(true)}
        >
          <SlidersHorizontal size={17} color={colors.text} />
          <AppText style={styles.filterPillText} numberOfLines={1}>
            {circleName} · {layerLabel}
          </AppText>
          <ChevronDown size={16} color={colors.textSubtle} />
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Search the map"
          style={styles.roundButton}
          onPress={onSearch}
        >
          <Search size={20} color={colors.text} />
        </Pressable>
      </View>

      {been && been.country_count > 0 ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${been.country_count} countries. Open the world view`}
          style={styles.pill}
          onPress={() =>
            router.push({ pathname: '/places', params: circleId ? { scope: String(circleId) } : {} })
          }
        >
          <AppText style={styles.pillNumber}>{been.country_count}</AppText>
          <AppText style={styles.pillText}>
            {been.country_count === 1 ? 'country' : 'countries'} · {been.place_count}{' '}
            {been.place_count === 1 ? 'place' : 'places'}
          </AppText>
          <AppText style={styles.pillLink}>World ›</AppText>
        </Pressable>
      ) : null}

      <Sheet visible={open} title="Show on the map" onClose={() => setOpen(false)}>
        <ScrollView style={{ maxHeight: 460 }}>
          <AppText style={styles.label}>CIRCLE</AppText>
          <Row label="All circles" on={circleId === null} onPress={() => onCircle(null)} />
          {circles.map((c) => (
            <Row
              key={c.id}
              label={c.name}
              on={circleId === c.id}
              onPress={() => onCircle(c.id)}
              dot={circles.length > 1 ? circleColor(c.id, ids) : undefined}
            />
          ))}
          <AppText style={styles.label}>SHOW</AppText>
          {LAYER_LABELS.map(([k, l]) => (
            <Row key={k} label={l} on={layers[k]} onPress={() => onLayers({ ...layers, [k]: !layers[k] })} />
          ))}
        </ScrollView>
      </Sheet>
    </View>
  );
}
