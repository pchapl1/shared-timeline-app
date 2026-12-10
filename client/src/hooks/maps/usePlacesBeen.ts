import { useQuery } from '@tanstack/react-query';

import { getPlacesBeen } from '@/services/places';

export function usePlacesBeen(scope: 'all' | 'me' | number) {
  return useQuery({ queryKey: ['places-been', String(scope)], queryFn: () => getPlacesBeen(scope) });
}
