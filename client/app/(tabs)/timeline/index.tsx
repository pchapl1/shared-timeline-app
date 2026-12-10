import { useMemo, useState } from 'react';
import { RefreshControl, ScrollView, View } from 'react-native';

import { router } from 'expo-router';

import { AppText } from '@/components/ui/AppText';
import { CircleChips } from '@/components/timeline/CircleChips';
import { TimelineHeader } from '@/components/timeline/TimelineHeader';
import { TimelineMonthSection } from '@/components/timeline/TimelineMonthSection';
import { TimelineSearchBar } from '@/components/timeline/TimelineSearchBar';
import { TimelineHero } from '@/components/timeline/TimelineHero';
import {
  findNextTrip,
  TripCountdownCard,
} from '@/components/timeline/TripCountdownCard';

import { useMemories } from '@/hooks/memories/useMemories';
import { useCircles } from '@/hooks/circles/useCircles';
import { useTrips } from '@/hooks/trips/useTrips';

import { colors } from '@/theme/colors';
import { NearbySomedayBanner } from '@/components/someday/NearbySomedayBanner';
import { timelineScreenStyles as styles } from '@/styles/timeline/timelineScreenStyles';

import { groupMemoriesByMonth } from '@/utils/timeline/groupMemoriesByMonth';
import { pickHeroMemory } from '@/utils/timeline/pickHeroMemory';

import type { Memory } from '@/types/memory';
import type { Trip } from '@/types/trip';
import { LoadingScreen, usePullToRefresh } from '@/components/ui/loading';

function memoryMatchesSearch(
  memory: Memory,
  query: string,
  circleName?: string
) {
  const normalizedQuery = query.trim().toLowerCase();

  if (!normalizedQuery) {
    return true;
  }

  const searchableText = [
    memory.title,
    memory.location_name,
    memory.created_by?.username,
    circleName,
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();

  return searchableText.includes(normalizedQuery);
}

function memoryMatchesCircleFilter(
  memory: Memory,
  selectedCircleId: number | null
) {
  if (selectedCircleId === null) {
    return true;
  }

  return memory.circle === selectedCircleId;
}

export default function TimelineScreen() {
  const pull = usePullToRefresh();
  const [isSearchVisible, setIsSearchVisible] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCircleId, setSelectedCircleId] =
    useState<number | null>(null);

  const { data: memories = [], isLoading: isMemoriesLoading } =
    useMemories();

  const { data: circles = [], isLoading: isCirclesLoading } =
    useCircles();

  const { data: trips = [] } = useTrips();

  const circleNameById = useMemo(() => {
    return circles.reduce<Record<number, string>>(
      (lookup, circle) => {
        lookup[circle.id] = circle.name;
        return lookup;
      },
      {}
    );
  }, [circles]);

  const filteredMemories = useMemo(() => {
    return memories.filter((memory) => {
      const circleName = circleNameById[memory.circle];

      return (
        memoryMatchesSearch(memory, searchQuery, circleName) &&
        memoryMatchesCircleFilter(memory, selectedCircleId)
      );
    });
  }, [
    memories,
    searchQuery,
    circleNameById,
    selectedCircleId,
  ]);

  const hero = useMemo(
    () => (searchQuery ? null : pickHeroMemory(filteredMemories)),
    [filteredMemories, searchQuery]
  );

  const nextTrip = useMemo(() => {
    const visibleTrips =
      selectedCircleId === null
        ? trips
        : trips.filter((trip) => trip.circle === selectedCircleId);

    return searchQuery ? null : findNextTrip(visibleTrips);
  }, [trips, selectedCircleId, searchQuery]);

  // While searching, show matching memories one by one instead of
  // folding them into trip chapters.
  const timelineMonths = useMemo(() => {
    if (searchQuery) {
      return groupMemoriesByMonth(filteredMemories);
    }

    const visibleTrips =
      selectedCircleId === null
        ? trips
        : trips.filter((trip) => trip.circle === selectedCircleId);

    return groupMemoriesByMonth(filteredMemories, visibleTrips);
  }, [filteredMemories, trips, selectedCircleId, searchQuery]);

  function handleTripPress(trip: Trip) {
    router.push({
      pathname: '/circles/[id]/trips/[tripId]',
      params: { id: String(trip.circle), tripId: String(trip.id) },
    });
  }

  function handleMemoryPress(memory: Memory) {
    router.push({
      pathname: '/circles/[id]/memories/[memoryId]',
      params: {
        id: memory.circle.toString(),
        memoryId: memory.id.toString(),
      },
    });
  }

  function handleSearchPress() {
    setIsSearchVisible((current) => !current);
  }

  function handleClearSearch() {
    setSearchQuery('');
  }

  const hasActiveFilters = selectedCircleId !== null;

  if (isMemoriesLoading || isCirclesLoading) {
    return (
      <View style={styles.container}>
        <TimelineHeader />

        <LoadingScreen variant="timeline" style={{ marginTop: 16 }} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <TimelineHeader
        onSearchPress={handleSearchPress}
      />

      {isSearchVisible && (
        <TimelineSearchBar
          value={searchQuery}
          onChangeText={setSearchQuery}
          onClear={handleClearSearch}
        />
      )}

      {circles.length > 1 && (
        <CircleChips
          circles={circles}
          selectedCircleId={selectedCircleId}
          onSelect={setSelectedCircleId}
        />
      )}

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.listContent}
        refreshControl={<RefreshControl {...pull} tintColor={colors.primary} />}
      >
        <NearbySomedayBanner />

        {hero && (
          <TimelineHero
            hero={hero}
            circleName={circleNameById[hero.memory.circle]}
            onPress={() => handleMemoryPress(hero.memory)}
          />
        )}

        {nextTrip && (
          <TripCountdownCard trip={nextTrip.trip} days={nextTrip.days} />
        )}

        {timelineMonths.length === 0 ? (
          <View style={styles.emptyCard}>
            <AppText variant="bodyStrong">
              {searchQuery || hasActiveFilters
                ? 'No memories found.'
                : 'No memories yet.'}
            </AppText>

            <AppText
              variant="bodySmall"
              color={colors.textMuted}
              style={styles.subtitle}
            >
              {searchQuery || hasActiveFilters
                ? 'Try changing your search or filters.'
                : 'Add your first memory to start building your timeline.'}
            </AppText>
          </View>
        ) : (
          timelineMonths.map((month) => (
            <TimelineMonthSection
              key={month.monthKey}
              month={month}
              circleNameById={circleNameById}
              onMemoryPress={handleMemoryPress}
              onTripPress={handleTripPress}
            />
          ))
        )}
      </ScrollView>
    </View>
  );
}