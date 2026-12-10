import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import * as travel from '@/services/travel';
import type { Passport, Residence, Stay } from '@/types/travel';

export const travelKeys = {
  passports: ['travel', 'passports'] as const,
  residences: ['travel', 'residences'] as const,
  stays: ['travel', 'stays'] as const,
  rules: (to: string[]) => ['travel', 'rules', [...to].sort().join(',')] as const,
};

export const usePassports = () => useQuery({ queryKey: travelKeys.passports, queryFn: travel.getPassports });
export const useResidences = () => useQuery({ queryKey: travelKeys.residences, queryFn: travel.getResidences });
export const useStays = () => useQuery({ queryKey: travelKeys.stays, queryFn: travel.getStays });

export function useVisaRules(to: string[], enabled = true) {
  return useQuery({
    queryKey: travelKeys.rules(to),
    queryFn: () => travel.getVisaRules(to),
    enabled: enabled && to.length > 0,
    staleTime: 1000 * 60 * 60,
  });
}

function useInvalidate(...keys: readonly (readonly string[])[]) {
  const qc = useQueryClient();
  return () => {
    keys.forEach((k) => qc.invalidateQueries({ queryKey: k }));
    qc.invalidateQueries({ queryKey: ['travel', 'rules'] });
  };
}

export function useAddPassport() {
  const done = useInvalidate(travelKeys.passports);
  return useMutation({ mutationFn: travel.addPassport, onSuccess: done });
}
export function useDeletePassport() {
  const done = useInvalidate(travelKeys.passports);
  return useMutation({ mutationFn: (p: Passport) => travel.deletePassport(p.id), onSuccess: done });
}
export function useAddResidence() {
  const done = useInvalidate(travelKeys.residences);
  return useMutation({ mutationFn: travel.addResidence, onSuccess: done });
}
export function useDeleteResidence() {
  const done = useInvalidate(travelKeys.residences);
  return useMutation({ mutationFn: (r: Residence) => travel.deleteResidence(r.id), onSuccess: done });
}
export function useAddStay() {
  const done = useInvalidate(travelKeys.stays);
  return useMutation({ mutationFn: travel.addStay, onSuccess: done });
}
export function useUpdateStay() {
  const done = useInvalidate(travelKeys.stays);
  return useMutation({
    mutationFn: ({ id, ...body }: Partial<Stay> & { id: number }) => travel.updateStay(id, body),
    onSuccess: done,
  });
}
export function useDeleteStay() {
  const done = useInvalidate(travelKeys.stays);
  return useMutation({ mutationFn: (s: Stay) => travel.deleteStay(s.id), onSuccess: done });
}
