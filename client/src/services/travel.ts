import { api } from './api';

import type { Passport, Residence, Stay, StayCandidates, VisaRule } from '@/types/travel';
import type { VisaAlert } from '@/types/travel';

export const getPassports = async () => (await api.get<Passport[]>('/passports/')).data;
export const addPassport = async (body: { country: string; expires?: string | null }) =>
  (await api.post<Passport>('/passports/', body)).data;
export const deletePassport = async (id: number) => api.delete(`/passports/${id}/`);

export const getResidences = async () => (await api.get<Residence[]>('/residences/')).data;
export const addResidence = async (body: Partial<Residence> & { country: string }) =>
  (await api.post<Residence>('/residences/', body)).data;
export const deleteResidence = async (id: number) => api.delete(`/residences/${id}/`);

export const getStays = async () => (await api.get<Stay[]>('/stays/')).data;
export const addStay = async (body: Partial<Stay> & { country: string; entered: string; left: string }) =>
  (await api.post<Stay>('/stays/', body)).data;
export const updateStay = async (id: number, body: Partial<Stay>) =>
  (await api.patch<Stay>(`/stays/${id}/`, body)).data;
export const deleteStay = async (id: number) => api.delete(`/stays/${id}/`);
export const checkIn = async (country: string, date: string) =>
  (await api.post<Stay>('/stays/checkin/', { country, date })).data;
export const getStayCandidates = async () =>
  (await api.get<StayCandidates>('/stays/candidates/')).data;

export async function getVisaRules(to: string[]) {
  const unique = [...new Set(to.map((c) => c.toUpperCase()))].slice(0, 30);
  if (!unique.length) return { passports: [] as string[], rules: [] as VisaRule[], source: '' };
  return (
    await api.get<{ passports: string[]; rules: VisaRule[]; source: string }>('/visa-rules/', {
      params: { to: unique.join(',') },
    })
  ).data;
}

export const getVisaAlerts = async () =>
  (await api.get<{ alerts: VisaAlert[] }>('/visa-alerts/')).data.alerts;
