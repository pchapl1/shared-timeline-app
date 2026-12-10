import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  addBringItem,
  addBringSlot,
  closePoll,
  createPoll,
  deleteBringItem,
  deletePoll,
  getBringSlots,
  getPolls,
  updateBringSlot,
  votePoll,
} from '@/services/gatherings';
import { inviteToTrip, rsvpToTrip } from '@/services/trips';

import type { Trip, TripPoll } from '@/types/trip';

const slotsKey = (tripId: number) => ['bringSlots', tripId];
const pollsKey = (tripId: number) => ['tripPolls', tripId];

// RSVP and invites return the updated plan; keep the cached copy in step.
function useTripUpdate<V>(tripId: number, mutationFn: (vars: V) => Promise<Trip>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: (trip) => {
      queryClient.setQueryData(['trip', tripId], trip);
      queryClient.invalidateQueries({ queryKey: ['trips'] });
    },
  });
}

export function useRsvp(tripId: number) {
  return useTripUpdate(tripId, rsvpToTrip);
}

export function useInvite(tripId: number) {
  return useTripUpdate(tripId, inviteToTrip);
}

export function useBringSlots(tripId: number, enabled = true) {
  return useQuery({
    queryKey: slotsKey(tripId),
    queryFn: () => getBringSlots(tripId),
    enabled: !!tripId && enabled,
  });
}

function useSlotsMutation<V, R>(tripId: number, mutationFn: (vars: V) => Promise<R>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: slotsKey(tripId) }),
  });
}

export const useAddBringItem = (tripId: number) => useSlotsMutation(tripId, addBringItem);
export const useDeleteBringItem = (tripId: number) => useSlotsMutation(tripId, deleteBringItem);
export const useAddBringSlot = (tripId: number) => useSlotsMutation(tripId, addBringSlot);
export const useUpdateBringSlot = (tripId: number) => useSlotsMutation(tripId, updateBringSlot);

export function usePolls(tripId: number) {
  return useQuery({
    queryKey: pollsKey(tripId),
    queryFn: () => getPolls(tripId),
    enabled: !!tripId,
  });
}

function usePollMutation<V>(tripId: number, mutationFn: (vars: V) => Promise<TripPoll>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: (poll) => {
      queryClient.setQueryData<TripPoll[]>(pollsKey(tripId), (polls = []) =>
        polls.some((item) => item.id === poll.id)
          ? polls.map((item) => (item.id === poll.id ? poll : item))
          : [poll, ...polls]
      );
    },
  });
}

export const useCreatePoll = (tripId: number) => usePollMutation(tripId, createPoll);
export const useVotePoll = (tripId: number) => usePollMutation(tripId, votePoll);
export const useClosePoll = (tripId: number) => usePollMutation(tripId, closePoll);

export function useDeletePoll(tripId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deletePoll,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: pollsKey(tripId) }),
  });
}
