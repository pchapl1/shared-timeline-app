import { useMemo } from 'react';

import { useMemories } from '@/hooks/memories/useMemories';
import { useTrips } from '@/hooks/trips/useTrips';

import { buildMapItems, groupMapItems } from '@/utils/maps/buildGlobalMapItems';

import type { MapDisplayItem } from '@/types/map';

// someday: the want-to-go pins from Someday lists.
export type MapLayers = { memories: boolean; plans: boolean; someday: boolean };

const todayIso = () => new Date().toISOString().slice(0, 10);
const yearOf = (item: MapDisplayItem) => Number(item.dateLabel?.slice(0, 4)) || null;

export function useSharedMapData({
  currentDelta,
  searchQuery,
  circleId = null,
  layers = { memories: true, plans: true, someday: true },
  year = null,
}: {
  currentDelta: number;
  searchQuery: string;
  circleId?: number | null;
  layers?: MapLayers;
  year?: number | null; // show memories up to and including this year
}) {
  const { data: memories = [] } = useMemories();
  const { data: trips = [] } = useTrips();

  // Plans are trips and gatherings that haven't ended. Past trips are
  // already on the map through their memories.
  const plans = useMemo(() => {
    const today = todayIso();
    return trips.filter((t) => (t.end_date || t.start_date) >= today);
  }, [trips]);

  const inCircle = (item: MapDisplayItem) => circleId === null || Number(item.circleId) === circleId;

  const everything = useMemo(
    () => buildMapItems({ memories, trips: plans, filter: 'all', searchQuery: '' }).filter(inCircle),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [memories, plans, circleId],
  );

  const years = useMemo(() => {
    const ys = everything.filter((i) => i.type === 'memory').map(yearOf).filter(Boolean) as number[];
    if (!ys.length) return [];
    const lo = Math.min(...ys);
    const hi = Math.max(...ys, new Date().getFullYear());
    return Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
  }, [everything]);

  const allMapItems = useMemo(
    () =>
      everything.filter((item) =>
        item.type === 'memory'
          ? layers.memories && (year === null || (yearOf(item) ?? 0) <= year)
          : layers.plans && year === null,
      ),
    [everything, layers.memories, layers.plans, year],
  );

  const searchedMapItems = useMemo(
    () =>
      buildMapItems({ memories, trips: plans, filter: 'all', searchQuery }).filter(inCircle),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [memories, plans, searchQuery, circleId],
  );

  const markerGroups = useMemo(
    () => [
      ...groupMapItems(allMapItems.filter((i) => i.type === 'memory'), currentDelta),
      ...groupMapItems(allMapItems.filter((i) => i.type === 'trip'), currentDelta).map((g) => ({
        ...g,
        key: `plan-${g.key}`,
      })),
    ],
    [allMapItems, currentDelta],
  );

  // The journey: memory places in date order, joined by the glowing path.
  const path = useMemo(() => {
    const visits = allMapItems
      .filter((i) => i.type === 'memory' && i.dateLabel)
      .sort((a, b) => (a.dateLabel! < b.dateLabel! ? -1 : 1));
    const points: { latitude: number; longitude: number }[] = [];
    for (const v of visits) {
      const last = points[points.length - 1];
      if (!last || Math.abs(last.latitude - v.latitude) > 0.5 || Math.abs(last.longitude - v.longitude) > 0.5) {
        points.push({ latitude: v.latitude, longitude: v.longitude });
      }
    }
    return points.slice(-80);
  }, [allMapItems]);

  return { allMapItems, searchedMapItems, markerGroups, years, path };
}
