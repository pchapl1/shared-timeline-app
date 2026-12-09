import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  addNote,
  addPet,
  addSitPhoto,
  deleteNote,
  deletePet,
  deleteSitPhoto,
  getNotes,
  getHikeStats,
  getSitPlan,
  getTodaysHike,
  markHiked,
  updateNote,
  updatePet,
  type NewPet,
} from '@/services/sits';

// Anything that changes a sit refreshes the sit, the plan lists and the planner.
function useRefresh(tripId: number) {
  const qc = useQueryClient();
  return () => {
    qc.invalidateQueries({ queryKey: ['trip', tripId] });
    qc.invalidateQueries({ queryKey: ['trips'] });
    qc.invalidateQueries({ queryKey: ['sit-plan'] });
  };
}

export function useSitNotes(tripId: number) {
  return useQuery({ queryKey: ['trip-notes', tripId], queryFn: () => getNotes(tripId), enabled: !!tripId });
}

export function useSitNoteActions(tripId: number) {
  const qc = useQueryClient();
  const done = () => qc.invalidateQueries({ queryKey: ['trip-notes', tripId] });
  return {
    add: useMutation({ mutationFn: (text: string) => addNote(tripId, text), onSuccess: done }),
    update: useMutation({ mutationFn: (v: { id: number; text: string }) => updateNote(v.id, v.text), onSuccess: done }),
    remove: useMutation({ mutationFn: (id: number) => deleteNote(id), onSuccess: done }),
  };
}

export function useSitPetActions(tripId: number) {
  const refresh = useRefresh(tripId);
  return {
    add: useMutation({ mutationFn: (pet: NewPet) => addPet(tripId, pet), onSuccess: refresh }),
    update: useMutation({
      mutationFn: (v: { id: number } & Partial<NewPet>) => updatePet(v.id, v),
      onSuccess: refresh,
    }),
    remove: useMutation({ mutationFn: (id: number) => deletePet(id), onSuccess: refresh }),
  };
}

export function useSitPhotoActions(tripId: number) {
  const refresh = useRefresh(tripId);
  return {
    add: useMutation({
      mutationFn: async (uris: string[]) => {
        for (let i = 0; i < uris.length; i++) await addSitPhoto(tripId, uris[i], i);
      },
      onSuccess: refresh,
    }),
    remove: useMutation({ mutationFn: (id: number) => deleteSitPhoto(id), onSuccess: refresh }),
  };
}

export function useSitPlan(enabled = true) {
  return useQuery({ queryKey: ['sit-plan'], queryFn: getSitPlan, enabled });
}

export function useTodaysHike(tripId: number, skip: number[], enabled = true) {
  return useQuery({
    queryKey: ['todays-hike', tripId, skip.join(',')],
    queryFn: () => getTodaysHike(tripId, skip),
    enabled: !!tripId && enabled,
  });
}

export function useHikeStats(tripId: number, scope: 'sit' | 'home' = 'sit') {
  return useQuery({
    queryKey: ['hike-stats', tripId, scope],
    queryFn: () => getHikeStats(tripId, scope),
    enabled: !!tripId,
  });
}

// After a hike: the pets who came and (later) the memory it became.
export function useMarkHiked(tripId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { idea: number; pets?: number[]; memory?: number | null }) =>
      markHiked(v.idea, { pets: v.pets, memory: v.memory }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['tripIdeas', tripId] });
      qc.invalidateQueries({ queryKey: ['todays-hike', tripId] });
      qc.invalidateQueries({ queryKey: ['hike-stats', tripId] });
      qc.invalidateQueries({ queryKey: ['me-year'] });
    },
  });
}
