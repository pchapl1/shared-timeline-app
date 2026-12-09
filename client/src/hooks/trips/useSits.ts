import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  addNote,
  addPet,
  addSitPhoto,
  deleteNote,
  deletePet,
  deleteSitPhoto,
  getNotes,
  getSitPlan,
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
