import { useEffect } from 'react';

import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import {
  SpaceGrotesk_400Regular,
  SpaceGrotesk_500Medium,
  SpaceGrotesk_600SemiBold,
  SpaceGrotesk_700Bold,
  useFonts,
} from '@expo-google-fonts/space-grotesk';
import {
  QueryClient,
  QueryClientProvider,
} from '@tanstack/react-query';

import { AuthProvider } from '../src/context/AuthContext';
import { InviteProvider } from '../src/context/InviteContext';
import { useNotificationSocket } from '@/hooks/useNotificationSocket';
import { colors } from '@/theme/colors';

SplashScreen.preventAutoHideAsync().catch(() => {});

/**
 * =====================================================
 * React Query Client
 *
 * This manages all server state caching for the app.
 * =====================================================
 */
const queryClient = new QueryClient();


export function SocketInitializer() {
  useNotificationSocket();

  return null;
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    SpaceGrotesk_400Regular,
    SpaceGrotesk_500Medium,
    SpaceGrotesk_600SemiBold,
    SpaceGrotesk_700Bold,
  });

  const ready = fontsLoaded || !!fontError;

  useEffect(() => {
    if (ready) {
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [ready]);

  if (!ready) {
    return null;
  }

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <InviteProvider>

          {/* Start notification WebSocket connection */}
          <SocketInitializer />

          <StatusBar style="light" />

          <Stack
            screenOptions={{
              headerShown: false,
              contentStyle: { backgroundColor: colors.background },
            }}
          >
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="create-circle" />
            <Stack.Screen name="create-memory" />
            <Stack.Screen name="create-trip" />
            <Stack.Screen name="login" />
            <Stack.Screen name="register" />
          </Stack>
        </InviteProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}