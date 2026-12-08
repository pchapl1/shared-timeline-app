import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import * as weather from '@/services/weather';
import type { TripIdea } from '@/types/trip';

const HOUR = 1000 * 60 * 60;

// The key includes what's scheduled when, so moving a stop refetches the
// rain swaps and "Good for today" ideas.
export function planWeatherKey(tripId: number, ideas: TripIdea[] = []) {
  const sig = ideas
    .map((i) => `${i.id}:${i.scheduled_date ?? ''}:${i.scheduled_time ?? ''}:${i.done_at ? 1 : 0}`)
    .sort()
    .join(',');
  return ['weather', 'plan', tripId, sig] as const;
}

export function usePlanWeather(tripId: number, ideas?: TripIdea[], enabled = true) {
  return useQuery({
    queryKey: planWeatherKey(tripId, ideas),
    queryFn: () => weather.getPlanWeather(tripId),
    enabled: enabled && tripId > 0,
    staleTime: HOUR / 2,
    placeholderData: (previous) => previous,
  });
}

export function useSetPlanWeather(tripId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: { outdoors?: boolean; rain_plan?: string }) => weather.setPlanWeather(tripId, body),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['weather', 'plan', tripId] }),
  });
}

export function useMemoryWeather(memoryId: number) {
  return useQuery({
    queryKey: ['weather', 'memory', memoryId],
    queryFn: () => weather.getMemoryWeather(memoryId),
    enabled: memoryId > 0,
    staleTime: HOUR * 24,
  });
}

export function useYearWeather(year: number) {
  return useQuery({
    queryKey: ['weather', 'year', year],
    queryFn: () => weather.getYearWeather(year),
    staleTime: HOUR * 6,
  });
}
