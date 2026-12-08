import { api } from './api';

import type { MemoryWeather, PlanWeather, YearWeather } from '@/types/weather';

export const getPlanWeather = async (tripId: number) =>
  (await api.get<PlanWeather>(`/weather/plans/${tripId}/`)).data;
export const setPlanWeather = async (tripId: number, body: { outdoors?: boolean; rain_plan?: string }) =>
  (await api.patch<PlanWeather>(`/weather/plans/${tripId}/settings/`, body)).data;
export const getMemoryWeather = async (memoryId: number) =>
  (await api.get<{ weather: MemoryWeather | null; attribution_url: string }>(`/weather/memories/${memoryId}/`)).data;
export const getYearWeather = async (year: number) =>
  (await api.get<YearWeather>(`/weather/year/${year}/`)).data;
