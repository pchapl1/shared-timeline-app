import { API_HOST } from '@/services/api';

export function getAbsoluteImageUrl(url?: string | null) {
  if (!url) {
    return null;
  }

  if (url.startsWith('http')) {
    return url;
  }

  return `${API_HOST}${url}`;
}