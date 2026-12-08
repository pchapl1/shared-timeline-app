// Ideas (with hearts) and bookings that belong to a trip.

import { api } from './api';

import type {
  EditableIdeaFields,
  NewTripBooking,
  NewTripIdea,
  TripBooking,
  TripIdea,
  TripIdeaComment,
} from '@/types/trip';

type Paginated<T> = { results: T[] };

function unwrap<T>(data: T[] | Paginated<T>) {
  return Array.isArray(data) ? data : data.results;
}

export async function getTripIdeas(tripId: number) {
  const response = await api.get<TripIdea[] | Paginated<TripIdea>>(
    '/trip-ideas/',
    { params: { trip: tripId } }
  );
  return unwrap(response.data);
}

export async function createTripIdea(payload: NewTripIdea) {
  const response = await api.post<TripIdea>('/trip-ideas/', payload);
  return response.data;
}

export async function toggleTripIdeaHeart(ideaId: number) {
  const response = await api.post<TripIdea>(`/trip-ideas/${ideaId}/heart/`);
  return response.data;
}

export async function updateTripIdea({
  id,
  ...changes
}: Partial<EditableIdeaFields> & { id: number }) {
  const response = await api.patch<TripIdea>(`/trip-ideas/${id}/`, changes);
  return response.data;
}

// Put an idea on a day (time optional), or take it off with date null.
export async function scheduleTripIdea({
  id,
  date,
  time,
}: {
  id: number;
  date: string | null;
  time?: string | null;
}) {
  const response = await api.post<TripIdea>(`/trip-ideas/${id}/schedule/`, {
    date,
    time: time ?? null,
  });
  return response.data;
}

export async function toggleTripIdeaDone(ideaId: number) {
  const response = await api.post<TripIdea>(`/trip-ideas/${ideaId}/done/`);
  return response.data;
}

export async function getIdeaComments(ideaId: number) {
  const response = await api.get<TripIdeaComment[] | Paginated<TripIdeaComment>>(
    '/trip-idea-comments/',
    { params: { idea: ideaId } }
  );
  return unwrap(response.data);
}

export async function addIdeaComment(payload: { idea: number; text: string }) {
  const response = await api.post<TripIdeaComment>('/trip-idea-comments/', payload);
  return response.data;
}

export async function deleteIdeaComment(commentId: number) {
  await api.delete(`/trip-idea-comments/${commentId}/`);
}

export type ItineraryRef = { type: 'idea' | 'booking'; id: number };

// Save the order of one itinerary day.
export async function reorderTripDay({
  tripId,
  items,
}: {
  tripId: number;
  items: ItineraryRef[];
}) {
  await api.post(`/trips/${tripId}/reorder/`, { items });
}

export async function deleteTripIdea(ideaId: number) {
  await api.delete(`/trip-ideas/${ideaId}/`);
}

export async function getTripBookings(tripId: number) {
  const response = await api.get<TripBooking[] | Paginated<TripBooking>>(
    '/trip-bookings/',
    { params: { trip: tripId } }
  );
  return unwrap(response.data);
}

export async function createTripBooking(payload: NewTripBooking) {
  const response = await api.post<TripBooking>('/trip-bookings/', payload);
  return response.data;
}

export async function deleteTripBooking(bookingId: number) {
  await api.delete(`/trip-bookings/${bookingId}/`);
}
