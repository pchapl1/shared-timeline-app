import { api } from './api';

import type {
  Rsvp,
  Trip,
  TripKind,
  UpdateTripPayload,
} from '@/types/trip';

type PaginatedTripsResponse = {
  count: number;
  next: string | null;
  previous: string | null;
  results: Trip[];
};

function normalizeTrips(response: Trip[] | PaginatedTripsResponse) {
  if (Array.isArray(response)) {
    return response;
  }

  return response.results;
}

export async function getTrips(circleId?: number) {
  const response = await api.get<Trip[] | PaginatedTripsResponse>(
    '/trips/'
  );

  const trips = normalizeTrips(response.data);

  if (!circleId) {
    return trips;
  }

  return trips.filter(
    (trip) => Number(trip.circle) === Number(circleId)
  );
}

export async function getTrip(tripId: number) {
  const response = await api.get<Trip>(
    `/trips/${tripId}/`
  );

  return response.data;
}

export async function createTrip(payload: {
  circle: number;
  title: string;
  description: string;
  start_date: string;
  end_date?: string;
  destination_name?: string;
  latitude?: string;
  longitude?: string;
  kind?: TripKind;
  start_time?: string | null;
  address?: string;
  // Circle members to invite to a gathering.
  invite_ids?: number[];
  // House-sits.
  arrival_time?: string | null;
  departure_time?: string | null;
  pet_parent_name?: string;
  sit_link?: string;
  sit_status?: string;
}) {
  const response = await api.post<Trip>(
    '/trips/',
    payload
  );

  return response.data;
}

export async function updateTrip(
  tripId: number,
  payload: UpdateTripPayload
) {
  const response = await api.patch<Trip>(
    `/trips/${tripId}/`,
    payload
  );

  return response.data;
}

export async function deleteTrip(tripId: number) {
  await api.delete(`/trips/${tripId}/`);
}
export async function rsvpToTrip({ tripId, rsvp }: { tripId: number; rsvp: Rsvp }) {
  const response = await api.post<Trip>(`/trips/${tripId}/rsvp/`, { rsvp });
  return response.data;
}

// Invite by exact username. Someone outside the circle joins as a guest.
export async function inviteToTrip({ tripId, username }: { tripId: number; username: string }) {
  const response = await api.post<Trip>(`/trips/${tripId}/invite/`, { username });
  return response.data;
}

/** The trip's invite link: friends who tap it join just this trip. */
export async function getTripJoinLink(tripId: number) {
  return (await api.post<{ code: string; url: string; uses: number }>(`/trips/${tripId}/join-code/`)).data;
}
