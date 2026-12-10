import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { getMe, getMyYear, updateMe, uploadMyPhoto } from '@/services/me';

import type { Me } from '@/types/me';

export function useMe() {
  return useQuery({ queryKey: ['me'], queryFn: getMe });
}

export function useUpdateMe() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateMe,
    onSuccess: (me: Me) => queryClient.setQueryData(['me'], me),
  });
}

export function useUploadMyPhoto() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: uploadMyPhoto,
    onSuccess: (me: Me) => queryClient.setQueryData(['me'], me),
  });
}

export function useMyYear(year: number) {
  return useQuery({ queryKey: ['me-year', year], queryFn: () => getMyYear(year) });
}

// The name your circles see: your display name, or your username.
export function shownName(me?: Me | null) {
  return me?.display_name?.trim() || me?.username || '';
}
