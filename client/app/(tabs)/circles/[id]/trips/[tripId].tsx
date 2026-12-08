import { useState } from 'react';
import { Alert, Pressable, ScrollView, View } from 'react-native';

import { router, useLocalSearchParams } from 'expo-router';
import { parseISO } from 'date-fns';

import { AppText } from '@/components/ui/AppText';
import { MemoryCard } from '@/components/memories/MemoryCard';
import { TripHeader } from '@/components/trips/TripHeader';
import { TripIdeasTab } from '@/components/trips/TripIdeasTab';
import { TripItineraryTab } from '@/components/trips/TripItineraryTab';
import { AddBookingSheet } from '@/components/trips/TripAddSheets';
import { IdeaFormSheet } from '@/components/trips/IdeaFormSheet';

import { useTrip } from '@/hooks/trips/useTrip';
import { useDeleteTrip } from '@/hooks/trips/useDeleteTrip';
import {
  useCreateTripBooking,
  useCreateTripIdea,
  useDeleteTripBooking,
  useReorderTripDay,
  useToggleTripIdeaHeart,
  useTripBookings,
  useTripIdeas,
} from '@/hooks/trips/useTripPlanning';
import { useCircleMemories } from '@/hooks/useCircleMemories';

import { colors } from '@/theme/colors';
import { tripPageStyles as styles } from '@/styles/trips/tripPageStyles';
import { tripPhase } from '@/utils/trips/tripDates';

type Tab = 'memories' | 'ideas' | 'itinerary';

const TAB_LABELS: Record<Tab, string> = {
  memories: 'Memories',
  ideas: 'Ideas',
  itinerary: 'Itinerary',
};

function explainDeleteError() {
  Alert.alert('Can’t remove this', 'Only the person who added it can remove it.');
}

export default function TripDetailScreen() {
  const { id, tripId, share } = useLocalSearchParams<{
    id: string;
    tripId: string;
    // Text or a link shared in from another app, to add as an idea.
    share?: string;
  }>();
  const circleId = Number(id);
  const numericTripId = Number(tripId);

  const { data: trip, isLoading } = useTrip(numericTripId);
  const { data: memoriesData } = useCircleMemories(circleId);
  const { data: ideas = [] } = useTripIdeas(numericTripId);
  const { data: bookings = [] } = useTripBookings(numericTripId);

  const deleteTripMutation = useDeleteTrip(circleId);
  const createIdea = useCreateTripIdea(numericTripId);
  const toggleHeart = useToggleTripIdeaHeart(numericTripId);
  const createBooking = useCreateTripBooking(numericTripId);
  const deleteBooking = useDeleteTripBooking(numericTripId);
  const reorderDay = useReorderTripDay(numericTripId);

  const [chosenTab, setChosenTab] = useState<Tab | null>(share ? 'ideas' : null);
  const [sheet, setSheet] = useState<'idea' | 'booking' | null>(share ? 'idea' : null);

  if (isLoading || !trip) {
    return (
      <View style={[styles.screen, styles.empty]}>
        <AppText style={styles.emptyTitle}>Loading trip…</AppText>
      </View>
    );
  }

  const phase = tripPhase(trip);
  // Before a trip, open on Ideas; once it has started, open on Memories.
  const tab: Tab = chosenTab ?? (phase === 'upcoming' ? 'ideas' : 'memories');
  const center =
    trip.latitude != null && trip.longitude != null
      ? { latitude: Number(trip.latitude), longitude: Number(trip.longitude) }
      : null;

  function openIdea(idea: { id: number }) {
    router.push({
      pathname: '/circles/[id]/trips/idea/[ideaId]',
      params: { id, tripId, ideaId: String(idea.id) },
    });
  }

  const tripMemories =
    memoriesData?.pages
      .flatMap((page) => page.results)
      .filter((memory) => memory.trip === trip.id) ?? [];

  function goBack() {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace({ pathname: '/circles/[id]/trips', params: { id } });
  }

  function addMemory() {
    router.push({
      pathname: '/circles/[id]/add-memory',
      params: { id, tripId: String(numericTripId) },
    });
  }

  function confirmDeleteTrip() {
    Alert.alert('Delete trip', `Delete "${trip!.title}"? Its memories stay in the circle.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteTripMutation.mutateAsync(trip!.id);
            router.replace({ pathname: '/circles/[id]/trips', params: { id } });
          } catch {
            Alert.alert('Error', 'Could not delete trip.');
          }
        },
      },
    ]);
  }

  function showOptions() {
    Alert.alert(trip!.title, undefined, [
      { text: 'Add a memory', onPress: addMemory },
      {
        text: 'Edit trip',
        onPress: () =>
          router.push({
            pathname: '/circles/[id]/trips/edit/[tripId]',
            params: { id, tripId },
          }),
      },
      { text: 'Delete trip', style: 'destructive', onPress: confirmDeleteTrip },
      { text: 'Cancel', style: 'cancel' },
    ]);
  }

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <TripHeader
          trip={trip}
          ideaCount={ideas.length}
          bookingCount={bookings.length}
          onBack={goBack}
          onMore={showOptions}
        />

        <View style={styles.tabs}>
          {(Object.keys(TAB_LABELS) as Tab[]).map((key) => {
            const active = key === tab;
            return (
              <Pressable
                key={key}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                style={[styles.tab, active && styles.activeTab]}
                onPress={() => setChosenTab(key)}
              >
                <AppText style={[styles.tabText, active && styles.activeTabText]}>
                  {TAB_LABELS[key]}
                </AppText>
              </Pressable>
            );
          })}
        </View>

        {tab === 'ideas' && (
          <TripIdeasTab
            ideas={ideas}
            duringTrip={phase === 'during'}
            center={center}
            onAdd={() => setSheet('idea')}
            onOpen={openIdea}
            onToggleHeart={(idea) => toggleHeart.mutate(idea.id)}
          />
        )}

        {tab === 'itinerary' && (
          <TripItineraryTab
            bookings={bookings}
            ideas={ideas}
            onAdd={() => setSheet('booking')}
            onOpenIdea={openIdea}
            onDeleteBooking={(booking) =>
              deleteBooking.mutate(booking.id, { onError: explainDeleteError })
            }
            onReorder={(items) => reorderDay.mutate(items)}
          />
        )}

        {tab === 'memories' && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <AppText style={styles.sectionHint}>
                {trip.description || 'Everything you saved from this trip.'}
              </AppText>
              <Pressable accessibilityRole="button" style={styles.addButton} onPress={addMemory}>
                <AppText style={styles.addButtonText}>+ Memory</AppText>
              </Pressable>
            </View>

            {tripMemories.length === 0 ? (
              <View style={styles.empty}>
                <AppText style={styles.emptyTitle}>No memories yet</AppText>
                <AppText style={styles.emptyText}>
                  Memories you add to this trip will show up here.
                </AppText>
              </View>
            ) : (
              <View style={styles.memoryList}>
                {tripMemories.map((memory) => (
                  <MemoryCard
                    key={memory.id}
                    memory={memory}
                    onPress={() =>
                      router.push({
                        pathname: '/circles/[id]/memories/[memoryId]',
                        params: { id, memoryId: String(memory.id) },
                      })
                    }
                  />
                ))}
              </View>
            )}
          </View>
        )}
      </ScrollView>

      <IdeaFormSheet
        visible={sheet === 'idea'}
        near={center}
        placeLabel={trip.destination_name || trip.title}
        sharedText={share ?? null}
        saving={createIdea.isPending}
        onClose={() => {
          setSheet(null);
          if (share) router.setParams({ share: undefined });
        }}
        onSave={(fields) =>
          createIdea.mutate({ ...fields, trip: trip.id }, {
            onSuccess: () => {
              setSheet(null);
              if (share) router.setParams({ share: undefined });
            },
            onError: () => Alert.alert('Error', 'Could not save the idea.'),
          })
        }
      />

      <AddBookingSheet
        visible={sheet === 'booking'}
        tripId={trip.id}
        defaultDate={parseISO(trip.start_date)}
        saving={createBooking.isPending}
        onClose={() => setSheet(null)}
        onSave={(booking) =>
          createBooking.mutate(booking, {
            onSuccess: () => setSheet(null),
            onError: () => Alert.alert('Error', 'Could not save the booking.'),
          })
        }
      />
    </View>
  );
}
