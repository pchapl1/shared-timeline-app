// The circle's Someday list: things you want to do one day.

import { api } from './api';

import type { SomedayComment, SomedayFields, SomedayItem } from '@/types/someday';

export async function getSomeday(circleId?: number) {
  const response = await api.get<SomedayItem[]>('/someday/', {
    params: circleId ? { circle: circleId } : undefined,
  });
  return response.data;
}

export async function createSomeday(payload: SomedayFields & { circle: number }) {
  const response = await api.post<SomedayItem>('/someday/', payload);
  return response.data;
}

export async function updateSomeday({ id, ...changes }: Partial<SomedayFields> & { id: number }) {
  const response = await api.patch<SomedayItem>(`/someday/${id}/`, changes);
  return response.data;
}

export async function deleteSomeday(id: number) {
  await api.delete(`/someday/${id}/`);
}

export async function toggleSomedayHeart(id: number) {
  const response = await api.post<SomedayItem>(`/someday/${id}/heart/`);
  return response.data;
}

// done: true/false, or leave it out to toggle. memory links the memory made from it.
export async function setSomedayDone({
  id,
  done,
  memory,
}: {
  id: number;
  done?: boolean;
  memory?: number | null;
}) {
  const body: Record<string, unknown> = {};
  if (done !== undefined) body.done = done;
  if (memory !== undefined) body.memory = memory;
  const response = await api.post<SomedayItem>(`/someday/${id}/done/`, body);
  return response.data;
}

export async function reorderSomeday(circle: number, ids: number[]) {
  await api.post('/someday/reorder/', { circle, ids });
}

export async function sortSomedayByHearts(circle: number) {
  await api.post('/someday/sort-by-hearts/', { circle });
}

export async function moveIdeaToSomeday(idea: number) {
  const response = await api.post<SomedayItem>('/someday/from-idea/', { idea });
  return response.data;
}

export async function getSomedayComments(item: number) {
  const response = await api.get<SomedayComment[]>('/someday-comments/', { params: { item } });
  return response.data;
}

export async function addSomedayComment(item: number, text: string) {
  const response = await api.post<SomedayComment>('/someday-comments/', { item, text });
  return response.data;
}

export async function deleteSomedayComment(id: number) {
  await api.delete(`/someday-comments/${id}/`);
}
