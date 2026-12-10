import {
  createContext,
  ReactNode,
  useContext,
  useEffect,
  useState,
} from 'react';
import { forgetPushToken } from '@/utils/push/push';

import AsyncStorage from '@react-native-async-storage/async-storage';
import { useQueryClient } from '@tanstack/react-query';

import { api, setAuthToken } from '../services/api';

import {
  AuthTokens,
  LoginData,
  RegisterData,
} from '../types/auth';

type AuthContextType = {
  tokens: AuthTokens | null;
  isLoading: boolean;
  login: (data: LoginData) => Promise<void>;
  register: (data: RegisterData) => Promise<void>;
  logout: () => Promise<void>;
  refreshAccessToken: () => Promise<string | null>;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [tokens, setTokens] = useState<AuthTokens | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const queryClient = useQueryClient();

  // The phone keeps loaded data between launches; drop it when the
  // account changes so nobody sees someone else's screens.
  async function forgetCachedData() {
    queryClient.clear();
    await AsyncStorage.removeItem('timelines-query-cache').catch(() => {});
  }

  useEffect(() => {
    loadStoredTokens();
  }, []);

  async function loadStoredTokens() {
    try {
      const storedTokens = await AsyncStorage.getItem('tokens');

      if (storedTokens) {
        const parsedTokens: AuthTokens = JSON.parse(storedTokens);

        setTokens(parsedTokens);
        setAuthToken(parsedTokens.access);
      }
    } finally {
      setIsLoading(false);
    }
  }

  async function login(data: LoginData) {
    const response = await api.post<AuthTokens>(
      '/auth/token/',
      data
    );

    await forgetCachedData();
    setTokens(response.data);
    setAuthToken(response.data.access);

    await AsyncStorage.setItem(
      'tokens',
      JSON.stringify(response.data)
    );
  }

  async function register(data: RegisterData) {
    await api.post('/auth/register/', data);

    await login({
      username: data.username,
      password: data.password,
    });
  }

  async function logout() {
    await forgetPushToken().catch(() => {});
    setTokens(null);
    setAuthToken(null);
    await forgetCachedData();

    await AsyncStorage.removeItem('tokens');
  }

  async function refreshAccessToken() {
    try {
      if (!tokens?.refresh) {
        await logout();
        return null;
      }

      const response = await api.post<{ access: string }>(
        '/auth/token/refresh/',
        {
          refresh: tokens.refresh,
        }
      );

      const updatedTokens: AuthTokens = {
        ...tokens,
        access: response.data.access,
      };

      setTokens(updatedTokens);
      setAuthToken(updatedTokens.access);

      await AsyncStorage.setItem(
        'tokens',
        JSON.stringify(updatedTokens)
      );

      return updatedTokens.access;
    } catch (error: any) {
      // Sign out only when the server rejects the saved login, not when
      // the phone is offline or the server is waking up.
      const status = error?.response?.status;
      if (status === 401 || status === 400) await logout();
      return null;
    }
  }

  return (
    <AuthContext.Provider
      value={{
        tokens,
        isLoading,
        login,
        register,
        logout,
        refreshAccessToken,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      'useAuth must be used inside AuthProvider'
    );
  }

  return context;
}