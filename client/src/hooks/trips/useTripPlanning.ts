import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  addIdeaComment,
  deleteIdeaComment,
  getIdeaComments,
  reorderTripDay,
  scheduleTripIdea,
  toggleTripIdeaDone,
  updateTripIdea,
  createTripBooking,
  createTripIdea,
  deleteTripBooking,
  deleteTripIdea,
  getTripBookings,
  getTripIdeas,
  toggleTripIdeaHeart,
} from '@/services/tripPlanning';

import type { ItineraryRef } from '@/services/tripPlanning';
import type { TripBooking, TripIdea } from '@/types/trip';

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

// Saves the idea the server sends back into the trip's list straight away.
function useIdeaMutation<V>(tripId: number, mutationFn: (vars: V) => Promise<TripIdea>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: (idea) => {
      queryClient.setQueryData<TripIdea[]>(ideasKey(tripId), (ideas = []) =>
        ideas.map((item) => (item.id === idea.id ? idea : item))
      );
    },
  });
}

export function useUpdateTripIdea(tripId: number) {
  return useIdeaMutation(tripId, updateTripIdea);
}

export function useScheduleTripIdea(tripId: number) {
  return useIdeaMutation(tripId, scheduleTripIdea);
}

export function useToggleTripIdeaDone(tripId: number) {
  return useIdeaMutation(tripId, toggleTripIdeaDone);
}

const commentsKey = (ideaId: number) => ['tripIdeaComments', ideaId];

export function useIdeaComments(ideaId: number) {
  return useQuery({
    queryKey: commentsKey(ideaId),
    queryFn: () => getIdeaComments(ideaId),
    enabled: !!ideaId,
  });
}

export function useAddIdeaComment(tripId: number, ideaId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: addIdeaComment,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: commentsKey(ideaId) });
      queryClient.invalidateQueries({ queryKey: ideasKey(tripId) });
    },
  });
}

export function useDeleteIdeaComment(tripId: number, ideaId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteIdeaComment,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: commentsKey(ideaId) });
      queryClient.invalidateQueries({ queryKey: ideasKey(tripId) });
    },
  });
}

// Reordering shows the new order at once and saves it in the background.
export function useReorderTripDay(tripId: number) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (items: ItineraryRef[]) => reorderTripDay({ tripId, items }),

    onMutate: async (items) => {
      const position = (type: string, id: number) =>
        items.findIndex((item) => item.type === type && item.id === id);

      queryClient.setQueryData<TripIdea[]>(ideasKey(tripId), (ideas = []) =>
        ideas.map((idea) => {
          const index = position('idea', idea.id);
          return index >= 0 ? { ...idea, day_order: index } : idea;
        })
      );
      queryClient.setQueryData<TripBooking[]>(bookingsKey(tripId), (bookings = []) =>
        bookings.map((booking) => {
          const index = position('booking', booking.id);
          return index >= 0 ? { ...booking, day_order: index } : booking;
        })
      );
    },

    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ideasKey(tripId) });
      queryClient.invalidateQueries({ queryKey: bookingsKey(tripId) });
    },
  });
}
