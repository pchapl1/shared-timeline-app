// Settings, behind the gear on the Me tab.

import { Alert, ScrollView, View } from 'react-native';

import { router } from 'expo-router';
import { Bell, Download, Lock, LogOut, Palette, Stamp, Trash2, UserRound } from 'lucide-react-native';

import { AppText } from '@/components/ui/AppText';
import { BackLink, Row } from '@/components/me/PageBits';
import { useAuth } from '@/context/AuthContext';
import { useAppTheme } from '@/context/ThemeContext';
import { meStyles as styles } from '@/styles/me/meStyles';
import { downloadMyData } from '@/utils/me/download';

export default function SettingsScreen() {
  const { logout } = useAuth();
  const { preference } = useAppTheme();
  const appearance =
    preference === 'sun' ? 'Follow the sun' : preference === 'system' ? 'Match my phone' : preference === 'light' ? 'Light' : 'Dark';

  function confirmLogout() {
    Alert.alert('Log out?', undefined, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Log out',
        style: 'destructive',
        onPress: async () => {
          await logout();
          router.replace('/login');
        },
      },
    ]);
  }

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.pageContent}>
      <BackLink label="Me" />
      <AppText style={styles.pageTitle}>Settings</AppText>

      <AppText style={styles.group}>YOU</AppText>
      <View style={styles.list}>
        <Row icon={UserRound} title="Profile" meta="Name, photo, bio, home city, cover" onPress={() => router.push('/settings/profile')} />
        <Row icon={Stamp} title="Passports and visas" last onPress={() => router.push('/visas/passports')} />
      </View>

      <AppText style={styles.group}>APP</AppText>
      <View style={styles.list}>
        <Row icon={Bell} title="Notifications" meta="Choose moments, mute circles" onPress={() => router.push('/settings/notifications')} />
        <Row icon={Palette} title="Appearance" meta={appearance} onPress={() => router.push('/settings/appearance')} />
        <Row icon={Lock} title="Location and privacy" last onPress={() => router.push('/settings/privacy')} />
      </View>

      <AppText style={styles.group}>ACCOUNT</AppText>
      <View style={styles.list}>
        <Row icon={Download} title="Download my memories" meta="Everything you added, as a file" onPress={() => void downloadMyData()} />
        <Row icon={LogOut} title="Log out" onPress={confirmLogout} />
        <Row icon={Trash2} title="Delete account" danger last onPress={() => router.push('/settings/delete')} />
      </View>
    </ScrollView>
  );
}
