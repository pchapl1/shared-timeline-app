// Delete account: everything you added goes. Circles and plans other people
// are still in are handed to another member, so they keep their memories.

import { useState } from 'react';
import { Alert, Pressable, ScrollView, TextInput, View } from 'react-native';

import { router } from 'expo-router';
import { Download } from 'lucide-react-native';

import { AppText } from '@/components/ui/AppText';
import { BackLink } from '@/components/me/PageBits';
import { useAuth } from '@/context/AuthContext';
import { useMe } from '@/hooks/me/useMe';
import { deleteMyAccount } from '@/services/me';
import { colors } from '@/theme/colors';
import { meStyles as styles } from '@/styles/me/meStyles';
import { downloadMyData } from '@/utils/me/download';

export default function DeleteAccountScreen() {
  const { data: me } = useMe();
  const { logout } = useAuth();
  const [typed, setTyped] = useState('');
  const [busy, setBusy] = useState(false);
  const ready = !!me && typed.trim().toLowerCase() === me.username.toLowerCase();

  function confirm() {
    if (!me || !ready) return;
    Alert.alert('Delete your account?', 'This can’t be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete everything',
        style: 'destructive',
        onPress: async () => {
          setBusy(true);
          try {
            await deleteMyAccount(me.username);
            await logout();
            router.replace('/login');
          } catch {
            setBusy(false);
            Alert.alert('Error', 'Could not delete your account. Please try again.');
          }
        },
      },
    ]);
  }

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.pageContent} keyboardShouldPersistTaps="handled">
      <BackLink label="Settings" />
      <AppText style={[styles.pageTitle, { color: colors.danger }]}>Delete account</AppText>

      <View style={{ backgroundColor: colors.surface, borderRadius: 22, padding: 16 }}>
        <AppText style={styles.body}>
          This deletes your account and everything you added: your memories and photos, comments, plans you made, stays, passports and
          your profile.
        </AppText>
        <AppText style={[styles.body, { marginTop: 10, color: colors.textMuted }]}>
          Circles and plans other people are in stay with them, along with everything they added.
        </AppText>

        <Pressable
          accessibilityRole="button"
          style={[styles.row, styles.rowLast, { marginTop: 8 }]}
          onPress={() => void downloadMyData()}
        >
          <Download size={18} color={colors.primary} />
          <AppText style={[styles.rowTitle, { color: colors.primary }]}>Download my memories first</AppText>
        </Pressable>
      </View>

      <AppText style={[styles.label, { marginTop: 20 }]}>Type your username ({me?.username}) to confirm</AppText>
      <TextInput
        style={styles.input}
        value={typed}
        onChangeText={setTyped}
        autoCapitalize="none"
        autoCorrect={false}
        placeholder={me?.username}
        placeholderTextColor={colors.textSubtle}
      />

      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled: !ready || busy }}
        disabled={!ready || busy}
        style={[styles.danger, (!ready || busy) && { opacity: 0.4 }]}
        onPress={confirm}
      >
        <AppText style={styles.dangerText}>{busy ? 'Deleting…' : 'Delete everything'}</AppText>
      </Pressable>
    </ScrollView>
  );
}
