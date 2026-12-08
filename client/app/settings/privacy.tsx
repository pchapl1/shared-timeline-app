// Location and privacy: your travel data is only ever yours.

import { useEffect, useState } from 'react';
import { Alert, Linking, Platform, ScrollView, Switch, View } from 'react-native';

import { Lock } from 'lucide-react-native';

import { AppText } from '@/components/ui/AppText';
import { BackLink, Row } from '@/components/me/PageBits';
import { colors } from '@/theme/colors';
import { meStyles as styles } from '@/styles/me/meStyles';
import { startTracking, stopTracking, trackingState, type TrackingState } from '@/utils/travel/countryCheck';

const TRACKING_TEXT: Record<TrackingState, string> = {
  background: 'On: counts the country you’re in as you travel',
  foreground: 'On when the app is open. Allow “Always” for automatic counting',
  off: 'Off',
};

export default function PrivacyScreen() {
  const [tracking, setTracking] = useState<TrackingState>('off');

  useEffect(() => {
    if (Platform.OS === 'web') return;
    trackingState().then(setTracking).catch(() => undefined);
  }, []);

  async function toggle(on: boolean) {
    if (on) {
      const state = await startTracking();
      setTracking(state);
      if (state === 'off') {
        Alert.alert('Location is off', 'Allow location for Timelines in Settings to count your days.', [
          { text: 'Not now', style: 'cancel' },
          { text: 'Open Settings', onPress: () => Linking.openSettings() },
        ]);
      }
    } else {
      await stopTracking();
      setTracking('off');
    }
  }

  const locked = (title: string, meta: string, last = false) => (
    <Row title={title} meta={meta} last={last} right={<Lock size={18} color={colors.success} />} />
  );

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.pageContent}>
      <BackLink label="Settings" />
      <AppText style={styles.pageTitle}>Location and privacy</AppText>

      <AppText style={styles.group}>LOCATION</AppText>
      <View style={styles.list}>
        <Row
          title="Count my days automatically"
          meta={TRACKING_TEXT[tracking]}
          last
          right={
            <Switch
              value={tracking !== 'off'}
              onValueChange={(value) => void toggle(value)}
              trackColor={{ true: colors.success, false: colors.surfaceMuted }}
              thumbColor={colors.text}
            />
          }
        />
      </View>
      <AppText style={styles.note}>
        Only the country and the date are saved, never where exactly you were.
      </AppText>

      <AppText style={styles.group}>ONLY YOU</AppText>
      <View style={styles.list}>
        {locked('Visas & days', 'Your stays and day counts')}
        {locked('Passports', 'Which passports you hold and when they expire')}
        {locked('Where you’ve been', 'The country checks above')}
        {locked('Your year and stats', 'The numbers on your Me tab', true)}
      </View>
      <AppText style={styles.note}>
        Circles only ever see the memories, plans and comments you share with them.
      </AppText>
    </ScrollView>
  );
}
