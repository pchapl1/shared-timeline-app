import { useState } from 'react';
import { Alert, Pressable, RefreshControl, ScrollView, View } from 'react-native';

import { router, useLocalSearchParams } from 'expo-router';
import { parseISO } from 'date-fns';

import { AppText } from '@/components/ui/AppText';
import { SunsetFill } from '@/components/ui/SunsetFill';
import { MemoryCard } from '@/components/memories/MemoryCard';
import { TripHeader } from '@/components/trips/TripHeader';
import { showAddMenu } from '@/utils/ui/addMenu';
import { TripVisaCard } from '@/components/travel/TripVisaCard';
import { VisaAlerts } from '@/components/travel/VisaAlerts';
import { TripJournal } from '@/components/travel/TripJournal';
import { PaidTripExtras } from '@/components/trips/PaidTripExtras';
import { shareWithFamily } from '@/utils/sharing/shareWithFamily';
import { TripPeople } from '@/components/trips/TripPeople';
import { TripIdeasTab } from '@/components/trips/TripIdeasTab';
import { TripItineraryTab } from '@/components/trips/TripItineraryTab';
import { AddBookingSheet } from '@/components/trips/TripAddSheets';
import { IdeaFormSheet } from '@/components/trips/IdeaFormSheet';
import { GatheringBringing } from '@/components/trips/gathering/GatheringBringing';
import { GatheringDetails } from '@/components/trips/gathering/GatheringDetails';
import { GatheringSchedule } from '@/components/trips/gathering/GatheringSchedule';
import { TripWeatherCard } from '@/components/weather/TripWeatherCard';
import { GatheringWeatherCard } from '@/components/weather/GatheringWeatherCard';
import { HousesitPage } from '@/components/trips/housesit/HousesitPage';
import { usePlanWeather } from '@/hooks/weather/useWeather';

import { useTrip } from '@/hooks/trips/useTrip';
import { useDeleteTrip } from '@/hooks/trips/useDeleteTrip';
import {
  useCreateTripBooking,
  useCreateTripIdea,
  useDeleteTripBooking,
  useReorderTripDay,
  useScheduleTripIdea,
  useToggleTripIdeaHeart,
  useTripBookings,
  useTripIdeas,
} from '@/hooks/trips/useTripPlanning';
import { useCircleMemories } from '@/hooks/useCircleMemories';

import { colors } from '@/theme/colors';
import { tripPageStyles as styles } from '@/styles/trips/tripPageStyles';
import { tripPhase } from '@/utils/trips/tripDates';
import { getAbsoluteImageUrl } from '@/utils/images/images';
import { LoadingScreen, usePullToRefresh } from '@/components/ui/loading';

type Tab = 'details' | 'bringing' | 'schedule' | 'memories' | 'ideas' | 'itinerary';

const TAB_LABELS: Record<Tab, string> = {
  details: 'Details',
  bringing: 'Bringing',
  schedule: 'Schedule',
  memories: 'Memories',
  ideas: 'Ideas',
  itinerary: 'Itinerary',
};

const TRIP_TABS: Tab[] = ['memories', 'ideas', 'itinerary'];
const GATHERING_TABS: Tab[] = ['details', 'bringing', 'ideas', 'schedule', 'memories'];

function explainDeleteError() {
  Alert.alert('Can’t remove this', 'Only the person who added it can remove it.');
}

export default function TripDetailScreen() {
  const pull = usePullToRefresh();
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
  const scheduleIdea = useScheduleTripIdea(numericTripId);
  const { data: weather } = usePlanWeather(numericTripId, ideas);
  // "Find rainy-day spots nearby" opens the idea search with this query.
  const [ideaQuery, setIdeaQuery] = useState<string | null>(null);

  const [chosenTab, setChosenTab] = useState<Tab | null>(share ? 'ideas' : null);
  const [sheet, setSheet] = useState<'idea' | 'booking' | null>(share ? 'idea' : null);

  if (isLoading || !trip) {
    return (
      <View style={styles.screen}>
        <LoadingScreen variant="page" style={{ paddingHorizontal: 20, paddingTop: 64 }} />
      </View>
    );
  }

  const phase = tripPhase(trip);
  const gathering = trip.kind === 'gathering';
  // Guests see the gathering but not the circle's memories.
  const tabs = gathering
    ? GATHERING_TABS.filter((key) => key !== 'memories' || !trip.is_guest)
    : TRIP_TABS;
  // Before a trip, open on Ideas (a gathering on its details); after, on Memories.
  const defaultTab: Tab = gathering
    ? phase === 'past' && !trip.is_guest
      ? 'memories'
      : 'details'
    : phase === 'upcoming'
      ? 'ideas'
      : 'memories';
  const tab: Tab = chosenTab && tabs.includes(chosenTab) ? chosenTab : defaultTab;
  const attendees = trip.attendees ?? [];
  const going = attendees.filter((a) => a.rsvp === 'going').length;
  const maybe = attendees.filter((a) => a.rsvp === 'maybe').length;
  const headerPills = gathering
    ? [`${going} going`, ...(maybe ? [`${maybe} maybe`] : []), `${attendees.length} invited`]
    : undefined;
  const center =
    trip.latitude != null && trip.longitude != null
      ? { latitude: Number(trip.latitude), longitude: Number(trip.longitude) }
      : null;

  // Where the trip goes: its destination plus any ideas with a place.
  const visaPoints = [
    ...(center ? [center] : []),
    ...ideas
      .filter((i) => i.latitude != null && i.longitude != null && !i.any_location)
      .map((i) => ({ latitude: Number(i.latitude), longitude: Number(i.longitude) })),
  ].slice(0, 12);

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

  // Guests can't see the circle's memories, so they get the sunset instead.
  const latestPhoto = trip.is_guest
    ? null
    : memoriesData?.pages
        .flatMap((page) => page.results)
        .map((m) => m.photos?.[0]?.image || m.photo)
        .find(Boolean);
  const fallbackPhoto = latestPhoto ? getAbsoluteImageUrl(latestPhoto) : null;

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

  // Lots of photos at once, sorted into a memory per day.
  function addPhotos() {
    router.push({
      pathname: '/circles/[id]/import-photos',
      params: { id, tripId: String(numericTripId) },
    });
  }

  function showAdd() {
    const options = [
      { label: 'An idea', onPress: () => { setChosenTab('ideas'); setSheet('idea'); } },
      ...(trip!.kind === 'gathering' ? [] : [{ label: 'A booking', onPress: () => { setChosenTab('itinerary'); setSheet('booking'); } }]),
      ...(trip!.is_guest ? [] : [{ label: 'A memory', onPress: addMemory }, { label: 'Photos, sorted by day', onPress: addPhotos }]),
    ];
    showAddMenu(`Add to ${trip!.title}`, options);
  }

  function confirmDeleteTrip() {
    Alert.alert(trip!.kind === 'housesit' ? 'Delete sit' : 'Delete trip', `Delete "${trip!.title}"? Its memories stay in the circle.`, [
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
    if (trip!.kind === 'housesit') {
      Alert.alert(trip!.title, undefined, [
        { text: 'Add photos with the pets', onPress: addMemory },
        {
          text: 'Edit name and place',
          onPress: () => router.push({ pathname: '/circles/[id]/trips/edit/[tripId]', params: { id, tripId } }),
        },
        { text: 'Delete sit', style: 'destructive', onPress: confirmDeleteTrip },
        { text: 'Cancel', style: 'cancel' },
      ]);
      return;
    }
    Alert.alert(trip!.title, undefined, [
      { text: 'Add a memory', onPress: addMemory },
      {
        text: 'Share with family (web link)',
        onPress: () => shareWithFamily({ kind: 'trip', trip: numericTripId }, trip!.title),
      },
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

  if (trip.kind === 'housesit') {
    return (
      <HousesitPage
        trip={trip}
        circleId={circleId}
        memories={tripMemories}
        onBack={goBack}
        onMore={showOptions}
        onAddPhotos={addPhotos}
      />
    );
  }

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl {...pull} tintColor={colors.primary} />}
      >
        <TripHeader
          trip={trip}
          ideaCount={ideas.length}
          bookingCount={bookings.length}
          onBack={goBack}
          onMore={showOptions}
          onAdd={showAdd}
          pills={headerPills}
          fallbackPhoto={fallbackPhoto}
        />

        {!gathering && !trip.is_guest ? (
          <TripPeople trip={trip} style={{ marginHorizontal: 20, marginTop: 14 }} />
        ) : null}

        {!gathering ? (
          <TripWeatherCard weather={weather} style={{ marginHorizontal: 20, marginTop: 14 }} />
        ) : null}

        {!gathering && phase !== 'past' ? (
          <VisaAlerts
            tripId={numericTripId}
            kinds={['passport_expiry']}
            title="PASSPORT"
            style={{ marginHorizontal: 20, marginTop: 14, marginBottom: 0 }}
          />
        ) : null}

        {!gathering && phase !== 'upcoming' ? (
          <TripJournal
            tripId={numericTripId}
            style={{ marginHorizontal: 20, marginTop: 14, marginBottom: 0 }}
          />
        ) : null}

        {!gathering && phase !== 'past' && visaPoints.length > 0 ? (
          <TripVisaCard
            points={visaPoints}
            start={trip.start_date}
            end={trip.end_date}
            style={{ marginHorizontal: 20, marginTop: 14, marginBottom: 0 }}
          />
        ) : null}

        <View style={styles.tabs}>
          {tabs.map((key) => {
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

        {tab === 'details' && (
          <View style={styles.section}>
            <GatheringWeatherCard trip={trip} weather={weather} style={{ marginBottom: 14 }} />
            <GatheringDetails trip={trip} circleId={circleId} />
          </View>
        )}

        {tab === 'bringing' && (
          <View style={styles.section}>
            <GatheringBringing trip={trip} />
          </View>
        )}

        {tab === 'schedule' && (
          <View style={styles.section}>
            <GatheringSchedule trip={trip} bookings={bookings} ideas={ideas} onOpenIdea={openIdea} />
          </View>
        )}

        {tab === 'ideas' && (
          <TripIdeasTab
            tripId={trip.id}
            ideas={ideas}
            duringTrip={phase === 'during'}
            center={center}
            onAdd={() => setSheet('idea')}
            onOpen={openIdea}
            onToggleHeart={(idea) => toggleHeart.mutate(idea.id)}
          />
        )}

        {tab === 'itinerary' && (
          <>
          <PaidTripExtras trip={trip} ideas={ideas} />
          <TripItineraryTab
            bookings={bookings}
            ideas={ideas}
            onAdd={() => setSheet('booking')}
            onOpenIdea={openIdea}
            onDeleteBooking={(booking) =>
              deleteBooking.mutate(booking.id, { onError: explainDeleteError })
            }
            onReorder={(items) => reorderDay.mutate(items)}
            weather={weather}
            onScheduleIdea={
              trip.is_guest
                ? undefined
                : (idea, date, time) => scheduleIdea.mutate({ id: idea.id, date, time })
            }
            onFindIndoor={() => {
              setIdeaQuery('museum');
              setSheet('idea');
            }}
          />
          </>
        )}

        {tab === 'memories' && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <AppText style={styles.sectionHint}>
                {trip.description || 'Everything you saved from this trip.'}
              </AppText>
              <Pressable accessibilityRole="button" style={styles.addButton} onPress={addMemory}>
                <SunsetFill />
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
        sharedText={share ?? ideaQuery}
        saving={createIdea.isPending}
        onClose={() => {
          setSheet(null);
          setIdeaQuery(null);
          if (share) router.setParams({ share: undefined });
        }}
        onSave={(fields) =>
          createIdea.mutate({ ...fields, trip: trip.id }, {
            onSuccess: () => {
              setSheet(null);
              setIdeaQuery(null);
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
