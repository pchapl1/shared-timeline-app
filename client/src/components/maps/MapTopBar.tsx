// Circle chips, layer chips, and the "14 countries" pill that opens the World view.

import { Pressable, ScrollView, View } from 'react-native';
import { router } from 'expo-router';

import { AppText } from '@/components/ui/AppText';
import { useCircles } from '@/hooks/circles/useCircles';
import { usePlacesBeen } from '@/hooks/maps/usePlacesBeen';
import type { MapLayers } from '@/hooks/maps/useSharedMapData';
import { mapExtrasStyles as styles } from '@/styles/maps/mapExtrasStyles';

import { SOMEDAY_NAME } from '@/utils/someday/somedayMeta';
import { circleColor } from './MapPins';

function Chip({ label, on, onPress, dot }: { label: string; on: boolean; onPress: () => void; dot?: string }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: on }}
      onPress={onPress}
      style={[styles.chip, on && styles.chipOn, dot ? { flexDirection: 'row', alignItems: 'center', gap: 6 } : null]}
    >
      {dot ? <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: dot }} /> : null}
      <AppText style={[styles.chipText, on && styles.chipTextOn]}>{label}</AppText>
    </Pressable>
  );
}

export function MapTopBar({
  circleId, onCircle, layers, onLayers,
}: {
  circleId: number | null;
  onCircle: (id: number | null) => void;
  layers: MapLayers;
  onLayers: (l: MapLayers) => void;
}) {
  const { data: circles = [] } = useCircles();
  const { data: been } = usePlacesBeen(circleId ?? 'all');

  return (
    <View style={styles.top} pointerEvents="box-none">
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
        <Chip label="All circles" on={circleId === null} onPress={() => onCircle(null)} />
        {circles.map((c) => (
          <Chip
            key={c.id}
            label={c.name}
            on={circleId === c.id}
            onPress={() => onCircle(c.id)}
            dot={circleId === null && circles.length > 1 ? circleColor(c.id, circles.map((x) => x.id)) : undefined}
          />
        ))}
      </ScrollView>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Chip label="Memories" on={layers.memories} onPress={() => onLayers({ ...layers, memories: !layers.memories })} />
        <Chip label="Plans" on={layers.plans} onPress={() => onLayers({ ...layers, plans: !layers.plans })} />
        <Chip label={SOMEDAY_NAME} on={layers.someday} onPress={() => onLayers({ ...layers, someday: !layers.someday })} />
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
    </View>
  );
}
