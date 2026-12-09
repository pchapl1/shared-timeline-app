import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

// The server address comes from EXPO_PUBLIC_API_URL (see .env.example).
// Without it, the app talks to a server running on this computer.
export const API_HOST = (
  process.env.EXPO_PUBLIC_API_URL ?? 'http://127.0.0.1:8000'
).replace(/\/+$/, '');

export const API_BASE_URL = `${API_HOST}/api`;

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

export const setAuthToken = (token: string | null) => {
  if (token) {
    api.defaults.headers.common.Authorization = `Bearer ${token}`;
  } else {
    delete api.defaults.headers.common.Authorization;
  }
};

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (
      error.response?.status === 401 &&
      !originalRequest._retry
    ) {
      originalRequest._retry = true;

      try {
        const storedTokens = await AsyncStorage.getItem('tokens');

        if (!storedTokens) {
          return Promise.reject(error);
        }

        const parsedTokens = JSON.parse(storedTokens);

        const refreshResponse = await axios.post(
          `${API_BASE_URL}/auth/token/refresh/`,
          {
            refresh: parsedTokens.refresh,
          }
        );

        const newTokens = {
          ...parsedTokens,
          access: refreshResponse.data.access,
        };

        await AsyncStorage.setItem(
          'tokens',
          JSON.stringify(newTokens)
        );

        setAuthToken(newTokens.access);

        originalRequest.headers = {
          ...originalRequest.headers,
          Authorization: `Bearer ${newTokens.access}`,
};

        return api(originalRequest);
      } catch (refreshError: any) {
        // Only forget the login when the server says it's no longer valid.
        // A dropped connection or a sleeping server must not sign you out.
        const status = refreshError?.response?.status;
        if (status === 401 || status === 400) {
          await AsyncStorage.removeItem('tokens');
          setAuthToken(null);
        }

        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);

export const createCircleInvite = async (
  circleId: number,
  invitedUserId: number
) => {
  const response = await api.post('/circle-invites/', {
    circle: circleId,
    invited_user: invitedUserId,
  });

  return response.data;
};

export const getPendingCircleInvites = async () => {
  const response = await api.get('/circle-invites/');

  return response.data.results;
};

export const acceptCircleInvite = async (inviteId: number) => {
  const response = await api.post(`/circle-invites/${inviteId}/accept/`);

  return response.data;
};

export const declineCircleInvite = async (inviteId: number) => {
  const response = await api.post(`/circle-invites/${inviteId}/decline/`);

  return response.data;
};

export type PersonResult = {
  id: number;
  username: string;
  name: string;
  photo_url: string | null;
  // For the circle passed in: already a member, or has a pending invite.
  status: 'member' | 'invited' | null;
};

export const searchUsers = async (query: string, circleId?: number): Promise<PersonResult[]> => {
  const response = await api.get('/auth/search/', { params: { q: query, circle: circleId } });

  if (Array.isArray(response.data)) {
    return response.data;
  }
  return response.data.results;
};