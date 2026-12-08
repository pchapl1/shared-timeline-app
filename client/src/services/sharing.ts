// Private web links for family: one trip, or your year.

import { api } from './api';

export type ShareLink = {
  id: number;
  token: string;
  kind: 'trip' | 'year';
  trip: number | null;
  trip_title?: string | null;
  year: number | null;
  url: string;
  views: number;
  active: boolean;
  created_at: string;
};

type Page<T> = T[] | { results: T[] };
const rows = <T,>(d: Page<T>) => (Array.isArray(d) ? d : d.results);

export async function getShareLinks() {
  return rows((await api.get<Page<ShareLink>>('/share-links/')).data);
}

export async function createShareLink(body: { kind: 'trip'; trip: number } | { kind: 'year'; year: number }) {
  return (await api.post<ShareLink>('/share-links/', body)).data;
}

export async function turnOffShareLink(id: number) {
  return (await api.patch<ShareLink>(`/share-links/${id}/`, { active: false })).data;
}
