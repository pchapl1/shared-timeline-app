import { api } from './api';

export type PlacesBeen = {
  scope: string;
  countries: { code: string; memories: number; days: number; first: string | null; last: string | null }[];
  country_count: number;
  place_count: number;
  world_share: number;
  newest: { code: string; date: string } | null;
};

export const getPlacesBeen = async (scope: 'all' | 'me' | number) =>
  (await api.get<PlacesBeen>('/places-been/', { params: { scope: String(scope) } })).data;
