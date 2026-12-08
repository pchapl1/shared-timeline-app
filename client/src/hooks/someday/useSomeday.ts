import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  addSomedayComment,
  createSomeday,
  deleteSomeday,
  deleteSomedayComment,
  getSomeday,
  getSomedayComments,
  moveIdeaToSomeday,
  reorderSomeday,
  setSomedayDone,
  sortSomedayByHearts,
  toggleSomedayHeart,
  updateSomeday,
} from '@/services/someday';

import type { SomedayItem } from '@/types/someday';

// ['someday', circleId] for one circle, ['someday', 'all'] for every circle.
const listKey = (circleId?: number) => ['someday', circleId ?? 'all'];
const commentsKey = (itemId: number) => ['somedayComments', itemId];

function useRefresh() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: ['someday'] });
}

export function useSomeday(circleId?: number, enabled = true) {
  return useQuery({
    queryKey: listKey(circleId),
    queryFn: () => getSomeday(circleId),
    enabled,
  });
}

export function useCreateSomeday() {
  const refresh = useRefresh();
  return useMutation({ mutationFn: createSomeday, onSuccess: refresh });
}

export function useUpdateSomeday() {
  const refresh = useRefresh();
  return useMutation({ mutationFn: updateSomeday, onSuccess: refresh });
}

export function useDeleteSomeday() {
  const refresh = useRefresh();
  return useMutation({ mutationFn: deleteSomeday, onSuccess: refresh });
}

export function useSomedayDone() {
  const refresh = useRefresh();
  return useMutation({ mutationFn: setSomedayDone, onSuccess: refresh });
}

export function useMoveIdeaToSomeday() {
  const refresh = useRefresh();
  return useMutation({ mutationFn: moveIdeaToSomeday, onSuccess: refresh });
}

// Hearts flip right away; the server answer replaces the guess.
export function useToggleSomedayHeart(circleId: number) {
  const queryClient = useQueryClient();
  const key = listKey(circleId);
  return useMutation({
    mutationFn: toggleSomedayHeart,
    onMutate: async (id: number) => {
      await queryClient.cancelQueries({ queryKey: key });
      const before = queryClient.getQueryData<SomedayItem[]>(key);
      queryClient.setQueryData<SomedayItem[]>(key, (items) =>
        items?.map((item) =>
          item.id === id
            ? {
                ...item,
                hearted_by_me: !item.hearted_by_me,
                heart_count: item.heart_count + (item.hearted_by_me ? -1 : 1),
              }
            : item
        )
      );
      return { before };
    },
    onError: (_error, _id, context) => {
      if (context?.before) queryClient.setQueryData(key, context.before);
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['someday'] }),
  });
}

// Saves a dragged order. The list shows the new order straight away.
export function useReorderSomeday(circleId: number) {
  const queryClient = useQueryClient();
  const key = listKey(circleId);
  return useMutation({
    mutationFn: (ids: number[]) => reorderSomeday(circleId, ids),
    onMutate: async (ids: number[]) => {
      await queryClient.cancelQueries({ queryKey: key });
      const before = queryClient.getQueryData<SomedayItem[]>(key);
      queryClient.setQueryData<SomedayItem[]>(key, (items) => {
        if (!items) return items;
        const byId = new Map(items.map((item) => [item.id, item]));
        const moved = ids
          .map((id, position) => {
            const item = byId.get(id);
            return item ? { ...item, position } : null;
          })
          .filter((item): item is SomedayItem => !!item);
        const rest = items.filter((item) => !ids.includes(item.id));
        return [...moved, ...rest];
      });
      return { before };
    },
    onError: (_error, _ids, context) => {
      if (context?.before) queryClient.setQueryData(key, context.before);
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['someday'] }),
  });
}

export function useSortSomedayByHearts(circleId: number) {
  const refresh = useRefresh();
  return useMutation({ mutationFn: () => sortSomedayByHearts(circleId), onSuccess: refresh });
}

export function useSomedayComments(itemId: number) {
  return useQuery({
    queryKey: commentsKey(itemId),
    queryFn: () => getSomedayComments(itemId),
    enabled: !!itemId,
  });
}

export function useAddSomedayComment(itemId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (text: string) => addSomedayComment(itemId, text),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: commentsKey(itemId) });
      queryClient.invalidateQueries({ queryKey: ['someday'] });
    },
  });
}

export function useDeleteSomedayComment(itemId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteSomedayComment,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: commentsKey(itemId) });
      queryClient.invalidateQueries({ queryKey: ['someday'] });
    },
  });
}
