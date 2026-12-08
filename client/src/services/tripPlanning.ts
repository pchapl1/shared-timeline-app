// Ideas (with hearts) and bookings that belong to a trip.

import { api } from './api';

import type {
  NewTripBooking,
  NewTripIdea,
  TripBooking,
  TripIdea,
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
