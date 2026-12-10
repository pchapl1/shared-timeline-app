// Every idea with a place, as a pin. Tap a pin to open the idea.

import { useMemo } from 'react';
import { View } from 'react-native';

import MapView, { Marker } from 'react-native-maps';

import { AppText } from '@/components/ui/AppText';
import { ideaCategories } from '@/components/trips/tripPlanningMeta';
import { colors } from '@/theme/colors';
import { ideaStyles as styles } from '@/styles/trips/ideaStyles';
import { ideaPoint, type Point } from '@/utils/trips/itinerary';

import type { TripIdea } from '@/types/trip';

type Props = {
  ideas: TripIdea[];
  center: Point | null;
  onOpen: (idea: TripIdea) => void;
};

export function IdeasMap({ ideas, center, onOpen }: Props) {
  const pinned = ideas
    .map((idea) => ({ idea, point: ideaPoint(idea) }))
    .filter((item): item is { idea: TripIdea; point: Point } => !!item.point);

  // Frame all the pins, or the trip's destination when there are none.
  const region = useMemo(() => {
    const points = pinned.length ? pinned.map((item) => item.point) : center ? [center] : [];
    if (!points.length) return undefined;

    const lats = points.map((p) => p.latitude);
    const lngs = points.map((p) => p.longitude);
    const minLat = Math.min(...lats);
    const maxLat = Math.max(...lats);
    const minLng = Math.min(...lngs);
    const maxLng = Math.max(...lngs);

    return {
      latitude: (minLat + maxLat) / 2,
      longitude: (minLng + maxLng) / 2,
      latitudeDelta: Math.max(0.03, (maxLat - minLat) * 1.5),
      longitudeDelta: Math.max(0.03, (maxLng - minLng) * 1.5),
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pinned.length, center?.latitude, center?.longitude]);

  return (
    <View>
      <View style={styles.map}>
        <MapView style={{ flex: 1 }} initialRegion={region} userInterfaceStyle="dark" showsUserLocation>
          {pinned.map(({ idea, point }) => {
            const meta = ideaCategories[idea.category] ?? ideaCategories.other;
            const Icon = meta.icon;
            return (
              <Marker
                key={idea.id}
                coordinate={point}
                title={idea.title}
                description={idea.place_name}
                onCalloutPress={() => onOpen(idea)}
              >
                <View style={[styles.pin, { backgroundColor: meta.tint }]}>
                  <Icon size={16} strokeWidth={2} color={colors.onImage} />
                </View>
              </Marker>
            );
          })}
        </MapView>
      </View>
      <AppText style={styles.mapHint}>
        {pinned.length
          ? 'Tap a pin, then its name, to open the idea.'
          : 'Ideas added from a place search show up here.'}
      </AppText>
    </View>
  );
}
