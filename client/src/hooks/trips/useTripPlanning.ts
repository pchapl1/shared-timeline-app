import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  createTripBooking,
  createTripIdea,
  deleteTripBooking,
  deleteTripIdea,
  getTripBookings,
  getTripIdeas,
  toggleTripIdeaHeart,
} from '@/services/tripPlanning';

import type { TripIdea } from '@/types/trip';

const ideasKey = (tripId: number) => ['tripIdeas', tripId];
const bookingsKey = (tripId: number) => ['tripBookings', tripId];

export function useTripIdeas(tripId: number) {
  return useQuery({
    queryKey: ideasKey(tripId),
    queryFn: () => getTripIdeas(tripId),
    enabled: !!tripId,
  });
}

export function useCreateTripIdea(tripId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createTripIdea,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ideasKey(tripId) }),
  });
}

export function useDeleteTripIdea(tripId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteTripIdea,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ideasKey(tripId) }),
  });
}

// Hearts flip straight away on screen, then settle with the server's answer.
export function useToggleTripIdeaHeart(tripId: number) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: toggleTripIdeaHeart,

    onMutate: async (ideaId: number) => {
      await queryClient.cancelQueries({ queryKey: ideasKey(tripId) });
      const previous = queryClient.getQueryData<TripIdea[]>(ideasKey(tripId));

      queryClient.setQueryData<TripIdea[]>(ideasKey(tripId), (ideas = []) =>
        ideas.map((idea) =>
          idea.id === ideaId
            ? {
                ...idea,
                hearted_by_me: !idea.hearted_by_me,
                heart_count: idea.heart_count + (idea.hearted_by_me ? -1 : 1),
              }
            : idea
        )
      );

      return { previous };
    },

    onError: (_error, _ideaId, context) => {
      if (context?.previous) {
        queryClient.setQueryData(ideasKey(tripId), context.previous);
      }
    },

    onSettled: () => queryClient.invalidateQueries({ queryKey: ideasKey(tripId) }),
  });
}

export function useTripBookings(tripId: number) {
  return useQuery({
    queryKey: bookingsKey(tripId),
    queryFn: () => getTripBookings(tripId),
    enabled: !!tripId,
  });
}

export function useCreateTripBooking(tripId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createTripBooking,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: bookingsKey(tripId) }),
  });
}

export function useDeleteTripBooking(tripId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteTripBooking,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: bookingsKey(tripId) }),
  });
}
