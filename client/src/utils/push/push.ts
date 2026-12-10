// Phone push notifications through Expo's free push service.
//
// The server decides what to send (it checks Settings > Notifications and
// muted circles). The app only has to: ask once at a good moment, send its
// token to the server, and open the right screen when a push is tapped.
//
// The iOS push entitlement arrives with the next interactive Mac build
// (`npx eas-cli@latest build -p ios --profile production --auto-submit`,
// answer yes to setting up push). Until then getting a token fails quietly.

import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import { api } from '@/services/api';

const TOKEN_KEY = 'pushToken';
const ASKED_KEY = 'pushAsked';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

/**
 * Register this phone for pushes. With `ask`, shows Apple's permission
 * prompt (only once: iOS never shows it twice anyway). Without it, only
 * refreshes the token when permission was already given.
 */
export async function registerForPush({ ask = false } = {}): Promise<boolean> {
  if (Platform.OS === 'web' || !Device.isDevice) return false;
  try {
    let { status } = await Notifications.getPermissionsAsync();
    if (status !== 'granted' && ask) {
      await AsyncStorage.setItem(ASKED_KEY, '1');
      ({ status } = await Notifications.requestPermissionsAsync());
    }
    if (status !== 'granted') return false;

    const projectId =
      Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
    const { data: token } = await Notifications.getExpoPushTokenAsync({ projectId });
    await api.post('/push-tokens/', { token });
    await AsyncStorage.setItem(TOKEN_KEY, token);
    return true;
  } catch {
    return false;
  }
}

/** Ask at a good moment (after your first memory or trip), once. */
export async function askForPushOnce(): Promise<void> {
  if (await AsyncStorage.getItem(ASKED_KEY)) return;
  await registerForPush({ ask: true });
}

export async function pushStatus(): Promise<'on' | 'off' | 'blocked'> {
  if (Platform.OS === 'web') return 'off';
  const { status, canAskAgain } = await Notifications.getPermissionsAsync();
  if (status === 'granted') return 'on';
  return canAskAgain ? 'off' : 'blocked';
}

/** On log out, stop pushes to this phone for that account. */
export async function forgetPushToken(): Promise<void> {
  const token = await AsyncStorage.getItem(TOKEN_KEY);
  if (!token) return;
  await AsyncStorage.removeItem(TOKEN_KEY);
  await api.delete('/push-tokens/', { data: { token } }).catch(() => {});
}

type PushData = { circle?: number; memory?: number; trip?: number; screen?: string };

/** Where a tapped push should open. */
export function pathFor(data: PushData): string | null {
  if (data.screen === 'invites') return '/invites';
  if (data.circle && data.memory) return `/circles/${data.circle}/memories/${data.memory}`;
  if (data.circle && data.trip) return `/circles/${data.circle}/trips/${data.trip}`;
  if (data.circle) return `/circles/${data.circle}`;
  return null;
}
