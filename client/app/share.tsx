// "Add to a trip": where things shared from other apps land. Pick a trip and
// the idea sheet opens with the place already searched.

import { Pressable, ScrollView, View } from 'react-native';

import { router } from 'expo-router';
import { clearSharedPayloads, useIncomingShare } from 'expo-sharing';
import { MapPin, X } from 'lucide-react-native';

import { AppText } from '@/components/ui/AppText';
import { useTrips } from '@/hooks/trips/useTrips';
import { colors } from '@/theme/colors';
import { shareStyles as styles } from '@/styles/trips/shareStyles';
import { formatTripDates, tripPhase } from '@/utils/trips/tripDates';
import { readSharedPlace } from '@/utils/trips/sharedPlace';
import { SkeletonList } from '@/components/ui/loading';

export default function ShareScreen() {
  const { sharedPayloads } = useIncomingShare();
  const { data: trips = [], isLoading } = useTrips();

  // Text and links together, e.g. "Half Acre\n4257 N Lincoln\nhttps://maps.apple.com/…".
  const shared = sharedPayloads
    .filter((item) => item.shareType === 'text' || item.shareType === 'url')
    .map((item) => item.value)
    .join('\n')
    .trim();

  const preview = readSharedPlace(shared);

  // Trips still being planned or happening now, soonest first.
  const openTrips = trips
    .filter((trip) => tripPhase(trip) !== 'past')
    .sort((a, b) => a.start_date.localeCompare(b.start_date));

  function close() {
    clearSharedPayloads();
    router.replace('/');
  }

  function addTo(trip: (typeof trips)[number]) {
    clearSharedPayloads();
    router.replace({
      pathname: '/circles/[id]/trips/[tripId]',
      params: { id: String(trip.circle), tripId: String(trip.id), share: shared },
    });
  }

  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        <AppText style={styles.title}>Add to a trip</AppText>
        <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={close}>
          <X size={24} color={colors.text} />
        </Pressable>
      </View>

      {!!shared && (
        <View style={styles.preview}>
          <MapPin size={20} color={colors.primary} />
          <View style={{ flex: 1 }}>
            <AppText style={styles.previewTitle} numberOfLines={2}>
              {preview.title || 'Shared link'}
            </AppText>
            <AppText style={styles.previewLink} numberOfLines={1}>
              {preview.address || preview.link}
            </AppText>
          </View>
        </View>
      )}

      <ScrollView contentContainerStyle={styles.list}>
        {isLoading ? (
          <SkeletonList variant="rows" />
        ) : openTrips.length === 0 ? (
          <AppText style={styles.muted}>
            No upcoming trips yet. Plan one first, then share places into it.
          </AppText>
        ) : (
          openTrips.map((trip) => (
            <Pressable
              key={trip.id}
              accessibilityRole="button"
              style={styles.trip}
              onPress={() => addTo(trip)}
            >
              <AppText style={styles.tripTitle}>{trip.title}</AppText>
              <AppText style={styles.muted}>
                {[trip.destination_name, formatTripDates(trip)].filter(Boolean).join(' · ')}
              </AppText>
            </Pressable>
          ))
        )}
      </ScrollView>
    </View>
  );
}
