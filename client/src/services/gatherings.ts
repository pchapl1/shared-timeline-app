// Potluck slots ("who's bringing what") and quick polls.

import { api } from './api';

import type { BringItem, BringSlot, TripPoll } from '@/types/trip';

type Paginated<T> = { results: T[] };

function unwrap<T>(data: T[] | Paginated<T>) {
  return Array.isArray(data) ? data : data.results;
}

export async function getBringSlots(tripId: number) {
  const response = await api.get<BringSlot[] | Paginated<BringSlot>>('/trip-bring-slots/', {
    params: { trip: tripId },
  });
  return unwrap(response.data);
}

export async function addBringSlot(payload: { trip: number; name: string; needed: number; order: number }) {
  const response = await api.post<BringSlot>('/trip-bring-slots/', payload);
  return response.data;
}

export async function updateBringSlot({ id, ...changes }: { id: number; needed?: number; name?: string }) {
  const response = await api.patch<BringSlot>(`/trip-bring-slots/${id}/`, changes);
  return response.data;
}

export async function addBringItem(payload: { slot: number; text: string }) {
  const response = await api.post<BringItem>('/trip-bring-items/', payload);
  return response.data;
}

export async function deleteBringItem(itemId: number) {
  await api.delete(`/trip-bring-items/${itemId}/`);
}

export async function getPolls(tripId: number) {
  const response = await api.get<TripPoll[] | Paginated<TripPoll>>('/trip-polls/', {
    params: { trip: tripId },
  });
  return unwrap(response.data);
}

export async function createPoll(payload: { trip: number; question: string; option_texts: string[] }) {
  const response = await api.post<TripPoll>('/trip-polls/', payload);
  return response.data;
}

export async function votePoll({ pollId, option }: { pollId: number; option: number }) {
  const response = await api.post<TripPoll>(`/trip-polls/${pollId}/vote/`, { option });
  return response.data;
}

export async function closePoll(pollId: number) {
  const response = await api.post<TripPoll>(`/trip-polls/${pollId}/close/`);
  return response.data;
}

export async function deletePoll(pollId: number) {
  await api.delete(`/trip-polls/${pollId}/`);
}
