// House-sits: pets, sit photos, signed notes and the sit planner.

import { api } from './api';

import type { HikeStats, PetSpecies, SitPlan, TodaysHike, TripIdea, TripNote, TripPet, TripPhoto } from '@/types/trip';

type Page<T> = T[] | { results: T[] };
const rows = <T,>(data: Page<T>) => (Array.isArray(data) ? data : data.results);

function imagePart(uri: string, index = 0) {
  let name = uri.split('/').pop()?.split('?')[0] || `photo-${index + 1}.jpg`;
  if (!name.includes('.')) name = `${name}.jpg`;
  const ext = name.split('.').pop()?.toLowerCase();
  const type = ext === 'png' ? 'image/png' : ext === 'webp' ? 'image/webp' : 'image/jpeg';
  return { uri, name, type } as unknown as Blob;
}

const multipart = { headers: { 'Content-Type': 'multipart/form-data' } };

export type NewPet = { name: string; species: PetSpecies; details?: string; photoUri?: string | null; order?: number };

export async function addPet(trip: number, pet: NewPet) {
  const form = new FormData();
  form.append('trip', String(trip));
  form.append('name', pet.name);
  form.append('species', pet.species);
  form.append('details', pet.details ?? '');
  form.append('order', String(pet.order ?? 0));
  if (pet.photoUri) form.append('photo', imagePart(pet.photoUri));
  return (await api.post<TripPet>('/trip-pets/', form, multipart)).data;
}

export async function updatePet(id: number, fields: Partial<NewPet>) {
  const form = new FormData();
  if (fields.name !== undefined) form.append('name', fields.name);
  if (fields.species !== undefined) form.append('species', fields.species);
  if (fields.details !== undefined) form.append('details', fields.details);
  if (fields.photoUri) form.append('photo', imagePart(fields.photoUri));
  return (await api.patch<TripPet>(`/trip-pets/${id}/`, form, multipart)).data;
}

export async function deletePet(id: number) {
  await api.delete(`/trip-pets/${id}/`);
}

export async function addSitPhoto(trip: number, uri: string, index = 0) {
  const form = new FormData();
  form.append('trip', String(trip));
  form.append('image', imagePart(uri, index));
  return (await api.post<TripPhoto>('/trip-photos/', form, multipart)).data;
}

export async function deleteSitPhoto(id: number) {
  await api.delete(`/trip-photos/${id}/`);
}

export async function getNotes(trip: number) {
  return rows((await api.get<Page<TripNote>>('/trip-notes/', { params: { trip } })).data);
}

export async function addNote(trip: number, text: string) {
  return (await api.post<TripNote>('/trip-notes/', { trip, text })).data;
}

export async function updateNote(id: number, text: string) {
  return (await api.patch<TripNote>(`/trip-notes/${id}/`, { text })).data;
}

export async function deleteNote(id: number) {
  await api.delete(`/trip-notes/${id}/`);
}

export async function getSitPlan() {
  return (await api.get<SitPlan>('/trips/sit-planner/')).data;
}

// Hikes: today's pick for a sit, totals, and ticking one off.
export async function getTodaysHike(trip: number, skip: number[] = []) {
  const params = skip.length ? { skip: skip.join(',') } : undefined;
  return (await api.get<TodaysHike>(`/trips/${trip}/todays-hike/`, { params })).data;
}

export async function getHikeStats(trip: number, scope: 'sit' | 'home' = 'sit') {
  const params = scope === 'home' ? { scope } : undefined;
  return (await api.get<HikeStats>(`/trips/${trip}/hike-stats/`, { params })).data;
}

export async function markHiked(idea: number, fields: { pets?: number[]; memory?: number | null }) {
  return (await api.post<TripIdea>(`/trip-ideas/${idea}/hiked/`, fields)).data;
}
