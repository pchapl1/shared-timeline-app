// Your own account: profile, your year, download, delete.

import { api } from './api';

import type { Me, MyYear, NotificationPrefs } from '@/types/me';

export async function getMe() {
  const response = await api.get<Me>('/me/');
  return response.data;
}

export type MeChanges = Partial<{
  display_name: string;
  bio: string;
  home_city: string;
  cover_memory: number | null;
  notifications: Partial<NotificationPrefs>;
  remove_photo: boolean;
}>;

export async function updateMe(changes: MeChanges) {
  const response = await api.patch<Me>('/me/', changes);
  return response.data;
}

export async function uploadMyPhoto(uri: string) {
  const form = new FormData();
  const name = uri.split('/').pop() || 'photo.jpg';
  form.append('photo', { uri, name, type: 'image/jpeg' } as unknown as Blob);
  const response = await api.patch<Me>('/me/', form, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return response.data;
}

export async function getMyYear(year: number) {
  const response = await api.get<MyYear>('/me/year/', { params: { year } });
  return response.data;
}

export async function exportMyData() {
  const response = await api.get<Record<string, unknown>>('/me/export/');
  return response.data;
}

export async function deleteMyAccount(username: string) {
  await api.delete('/me/', { data: { confirm: username } });
}
