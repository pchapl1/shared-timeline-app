import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';

import { Stack, router } from 'expo-router';
import * as Notifications from 'expo-notifications';
import * as SplashScreen from 'expo-splash-screen';
import * as Updates from 'expo-updates';
import { StatusBar } from 'expo-status-bar';
import {
  Outfit_400Regular,
  Outfit_500Medium,
  Outfit_600SemiBold,
  Outfit_700Bold,
  useFonts,
} from '@expo-google-fonts/outfit';
import { QueryClient, useQueryClient } from '@tanstack/react-query';
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { createAsyncStoragePersister } from '@tanstack/query-async-storage-persister';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { AuthProvider, useAuth } from '../src/context/AuthContext';
import { InviteProvider } from '../src/context/InviteContext';
import { ThemeProvider, useAppTheme } from '@/context/ThemeContext';
import { useNotificationSocket } from '@/hooks/useNotificationSocket';
import { TopLoadingLine } from '@/components/ui/loading';
import { colors } from '@/theme/colors';
// Loads the background country check so iOS can wake it.
import { checkNow } from '@/utils/travel/countryCheck';
import { refreshTripWindows } from '@/utils/travel/journal';
import { syncWidgets } from '@/utils/widgets/syncWidgets';
import { pathFor, registerForPush } from '@/utils/push/push';

SplashScreen.preventAutoHideAsync().catch(() => {});

/**
 * =====================================================
 * React Query Client
 *
 * This manages all server state caching for the app.
 * =====================================================
 */
// Data is kept on the phone for a week (Phillip's pick, Dec 10: "show last
// data instantly"), so screens open on what you saw last time and refresh
// quietly while the line at the top glides. Cleared on log out, and after
// each app update in case the data's shape changed.
const WEEK = 7 * 24 * 60 * 60 * 1000;
const queryClient = new QueryClient({
  defaultOptions: { queries: { gcTime: WEEK } },
});
export const queryPersister = createAsyncStoragePersister({
  storage: AsyncStorage,
  key: 'timelines-query-cache',
  throttleTime: 2000,
});
const persistOptions = {
  persister: queryPersister,
  maxAge: WEEK,
  buster: Updates.updateId ?? 'embedded',
};


export function SocketInitializer() {
  useNotificationSocket();

  return null;
}

// Visas & days: note which country you're in whenever the app opens.
function CountryCheckInitializer() {
  const queryClient = useQueryClient();

  useEffect(() => {
    const run = () => {
      refreshTripWindows().catch(() => {});
      syncWidgets().catch(() => {});
      return checkNow()
        .then((code) => {
          if (code) queryClient.invalidateQueries({ queryKey: ['travel', 'stays'] });
        })
        .catch(() => {});
    };
    run();
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') run();
    });
    return () => sub.remove();
  }, [queryClient]);

  return null;
}

// Over-the-air updates: look for a new version whenever the app comes to the
// front, download it quietly, and switch to it the next time you come back
// after being away for 30 seconds or more (so it never reloads in the middle
// of picking a photo or returning from Apple Maps).
function UpdatesInitializer() {
  useEffect(() => {
    if (__DEV__ || !Updates.isEnabled) return;
    let leftAt = 0;
    let pending = false;
    const check = () => {
      Updates.checkForUpdateAsync()
        .then((r) => (r.isAvailable ? Updates.fetchUpdateAsync() : null))
        .then((r) => {
          if (r?.isNew) pending = true;
        })
        .catch(() => {});
    };
    check();
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'background') leftAt = Date.now();
      if (state !== 'active') return;
      if (pending && leftAt && Date.now() - leftAt >= 30_000) {
        Updates.reloadAsync().catch(() => {});
        return;
      }
      check();
    });
    return () => sub.remove();
  }, []);

  return null;
}

// Push notifications: refresh this phone's token when signed in, and open
// the right screen when a push is tapped (also when it launched the app).
function PushInitializer() {
  const { tokens } = useAuth();
  const signedIn = !!tokens?.access;
  const last = Notifications.useLastNotificationResponse();
  const opened = useRef<string | null>(null);

  useEffect(() => {
    if (signedIn) registerForPush().catch(() => {});
  }, [signedIn]);

  useEffect(() => {
    if (!signedIn || !last) return;
    const id = last.notification.request.identifier;
    if (opened.current === id) return;
    opened.current = id;
    const path = pathFor((last.notification.request.content.data ?? {}) as never);
    if (path) router.push(path as never);
  }, [signedIn, last]);

  return null;
}

// Everything that shows the app's colours, inside ThemeProvider so it
// redraws when dark/light changes.
function ThemedStack() {
  const { scheme } = useAppTheme();

  return (
    <>
      <StatusBar style={scheme === 'light' ? 'dark' : 'light'} />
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
        <Stack.Screen name="add-housesit" />
        <Stack.Screen name="sits" />
        <Stack.Screen name="hikes" />
        <Stack.Screen name="join" />
        <Stack.Screen name="share" />
        <Stack.Screen name="visas" />
        <Stack.Screen name="places" />
        <Stack.Screen name="settings" />
        <Stack.Screen name="me" />
        <Stack.Screen name="login" />
        <Stack.Screen name="register" />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Outfit_400Regular,
    Outfit_500Medium,
    Outfit_600SemiBold,
    Outfit_700Bold,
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
    <PersistQueryClientProvider client={queryClient} persistOptions={persistOptions}>
      <AuthProvider>
        <InviteProvider>

          {/* Start notification WebSocket connection */}
          <SocketInitializer />
          <CountryCheckInitializer />
          <PushInitializer />
          <UpdatesInitializer />

          <ThemeProvider>
            <ThemedStack />
            <TopLoadingLine />
          </ThemeProvider>
        </InviteProvider>
      </AuthProvider>
    </PersistQueryClientProvider>
  );
}