import { useMemo, useState } from 'react';

import {
  FlatList,
  RefreshControl,
  Text,
  View,
} from 'react-native';
import { formatDistanceToNow } from 'date-fns';

import { router, useLocalSearchParams } from 'expo-router';

import { CircleTripsTab } from '@/components/circles/CircleTripsTab';
import { CircleHeader } from '@/components/circles/CircleHeader';
import { CircleMembersTab } from '@/components/circles/CircleMembersTab';
import { CirclePhotosTab } from '@/components/circles/CirclePhotosTab';
import {
  CircleTimelineEmpty,
  CircleTimelineFooter,
  CircleTimelineHeader,
  CircleTimelineMemoryItem,
  monthOf,
  sortByWhenItHappened,
} from '@/components/circles/CircleTimelineTab';

import type { CircleTab } from '@/components/circles/CircleTabs';

import { useAuth } from '@/context/AuthContext';
import { useCircle } from '@/hooks/circles/useCircle';
import { useCircleMemories } from '@/hooks/useCircleMemories';
import { useTrips } from '@/hooks/trips/useTrips';
import { TripChapterCard } from '@/components/timeline/TripChapterCard';

import type { Memory } from '@/types/memory';
import type { Trip } from '@/types/trip';

// A trip's memories fold into one chapter card on the circle timeline (the
// timeline decision: "a trip shows as one chapter card"); Phillip, Dec 10.
type TimelineEntry =
  | { kind: 'memory'; key: string; memory: Memory; month: string }
  | { kind: 'trip'; key: string; trip: Trip; memories: Memory[]; month: string };

import { colors } from '@/theme/colors';
import { circleTimelineStyles as styles } from '@/styles/circles/circleTimelineStyles';
import { LoadingScreen } from '@/components/ui/loading';

export default function CircleDetailScreen() {
  const [activeTab, setActiveTab] =
    useState<CircleTab>('timeline');

  const { id } = useLocalSearchParams<{ id: string }>();
  const circleId = Number(id);

  const { isLoading: authLoading, tokens } = useAuth();

  const {
    data: circle,
    isLoading: isCircleLoading,
    refetch: refetchCircle,
  } = useCircle(id);

  const {
    data: memoriesData,
    isLoading: isMemoriesLoading,
    refetch: refetchMemories,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useCircleMemories(circleId);

  const memories = useMemo(
    () =>
      memoriesData?.pages.flatMap((page) => page.results) ?? [],
    [memoriesData]
  );

  const sortedMemories = useMemo(() => sortByWhenItHappened(memories), [memories]);

  const { data: circleTrips = [] } = useTrips(circleId);
  const entries = useMemo<TimelineEntry[]>(() => {
    const tripsById = new Map(circleTrips.map((t) => [t.id, t]));
    const byTrip = new Map<number, Memory[]>();
    sortedMemories.forEach((m) => {
      if (m.trip && tripsById.has(m.trip)) byTrip.set(m.trip, [...(byTrip.get(m.trip) ?? []), m]);
    });
    const out: TimelineEntry[] = [];
    const placed = new Set<number>();
    sortedMemories.forEach((m) => {
      const trip = m.trip ? tripsById.get(m.trip) : undefined;
      if (trip) {
        if (placed.has(trip.id)) return;
        placed.add(trip.id);
        out.push({ kind: 'trip', key: `trip-${trip.id}`, trip, memories: byTrip.get(trip.id) ?? [m], month: monthOf(m) });
      } else {
        out.push({ kind: 'memory', key: `memory-${m.id}`, memory: m, month: monthOf(m) });
      }
    });
    return out;
  }, [sortedMemories, circleTrips]);


  const lastActivityText = useMemo(() => {
    if (!sortedMemories.length) {
      return 'No activity yet';
    }

  const newest = Math.max(...sortedMemories.map((m) => new Date(m.created_at ?? 0).getTime()));
  return `Last activity ${formatDistanceToNow(newest, { addSuffix: true })}`;
}, [sortedMemories]);

  function handleRefresh() {
    refetchCircle();
    refetchMemories();
  }

  if (authLoading || isCircleLoading || !tokens || !circle) {
    return (
      <View style={styles.screen}>
        <View style={styles.contentContainer}>
          <LoadingScreen variant="page" style={{ paddingHorizontal: 20, paddingTop: 64 }} />
        </View>
      </View>
    );
  }

  if (activeTab !== 'timeline') {
    return (
      <View style={styles.screen}>
        <FlatList
          data={[activeTab]}
          keyExtractor={(item) => item}
          renderItem={() => {
            if (activeTab === 'trips') {
              return <CircleTripsTab circle={circle} />;
            }

            if (activeTab === 'members') {
              return <CircleMembersTab circle={circle} />;
            }

            if (activeTab === 'albums') {
              return <CirclePhotosTab circleId={circle.id} memories={sortedMemories} />;
            }

            return null;
          }}
          ListHeaderComponent={
            <CircleHeader
              circle={circle}
              activeTab={activeTab}
              onChangeTab={setActiveTab}
              lastActivityText={lastActivityText}
            />
          }
          refreshControl={
            <RefreshControl
              refreshing={false}
              onRefresh={handleRefresh}
              tintColor={colors.primary}
            />
          }
          contentContainerStyle={styles.contentContainer}
          showsVerticalScrollIndicator={false}
        />
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <FlatList
        data={entries}
        keyExtractor={(entry) => entry.key}
        renderItem={({ item, index }) => {
          const monthLabel = index > 0 && item.month !== entries[index - 1].month ? item.month : null;
          if (item.kind === 'trip') {
            return (
              <View>
                {monthLabel ? (
                  <View style={styles.timelineTab}>
                    <Text style={styles.monthHeading}>{monthLabel}</Text>
                  </View>
                ) : null}
                <View style={styles.chapterWrap}>
                  <TripChapterCard
                    trip={item.trip}
                    memories={item.memories}
                    onPress={() =>
                      router.push({
                        pathname: '/circles/[id]/trips/[tripId]',
                        params: { id: String(circle.id), tripId: String(item.trip.id) },
                      })
                    }
                  />
                </View>
              </View>
            );
          }
          return (
            <CircleTimelineMemoryItem
              circleId={circle.id}
              memory={item.memory}
              isFirstItem={index === 0}
              monthLabel={monthLabel}
            />
          );
        }}
        ListHeaderComponent={
          <>
            <CircleHeader
              circle={circle}
              activeTab={activeTab}
              onChangeTab={setActiveTab}
              lastActivityText={lastActivityText}
            />

            <CircleTimelineHeader memories={sortedMemories} />
          </>
        }
        ListEmptyComponent={
          isMemoriesLoading ? null : <CircleTimelineEmpty />
        }
        ListFooterComponent={
          <CircleTimelineFooter
            isFetchingNextPage={isFetchingNextPage}
          />
        }
        refreshControl={
          <RefreshControl
            refreshing={false}
            onRefresh={handleRefresh}
            tintColor={colors.primary}
          />
        }
        onEndReached={() => {
          if (hasNextPage && !isFetchingNextPage) {
            fetchNextPage();
          }
        }}
        onEndReachedThreshold={0.4}
        contentContainerStyle={styles.contentContainer}
        showsVerticalScrollIndicator={false}
      />
    </View>
  );
}