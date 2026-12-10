// "You're invited" cards at the top of the Circles tab (Phillip, Dec 9: there
// was no way to find a circle invite in the app except the push notification).

import { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Mail } from 'lucide-react-native';

import { AppText } from '@/components/ui/AppText';
import { SunsetFill } from '@/components/ui/SunsetFill';
import { useInvites } from '@/context/InviteContext';
import { acceptCircleInvite, declineCircleInvite, getPendingCircleInvites } from '@/services/api';
import { colors } from '@/theme/colors';
import { themed } from '@/theme/scheme';
import { cardSurface } from '@/theme/surfaces';
import { radius } from '@/theme/radius';
import { spacing } from '@/theme/spacing';
import { fonts } from '@/theme/typography';
import { LoadingDots } from '@/components/ui/loading';

type Invite = {
  id: number;
  circle: number;
  circle_name: string;
  invited_by_username: string;
  status: string;
};

export function PendingInvites() {
  const qc = useQueryClient();
  const { refreshInviteCount } = useInvites();
  const [busy, setBusy] = useState<number | null>(null);
  const { data: invites = [], refetch } = useQuery({
    queryKey: ['invites', 'pending'],
    queryFn: async () => {
      const data: Invite[] = await getPendingCircleInvites();
      return data.filter((i) => i.status?.toLowerCase() === 'pending');
    },
  });

  useFocusEffect(
    useCallback(() => {
      refetch();
    }, [refetch]),
  );

  async function answer(invite: Invite, yes: boolean) {
    setBusy(invite.id);
    try {
      if (yes) await acceptCircleInvite(invite.id);
      else await declineCircleInvite(invite.id);
      await qc.invalidateQueries({ queryKey: ['invites'] });
      refreshInviteCount().catch(() => {});
      if (yes) {
        await qc.invalidateQueries({ queryKey: ['circles'] });
        router.push({ pathname: '/circles/[id]', params: { id: String(invite.circle) } });
      }
    } catch {
      Alert.alert('That didn’t work', 'Check your connection and try again.');
    } finally {
      setBusy(null);
    }
  }

  if (!invites.length) return null;

  return (
    <View style={styles.wrap}>
      {invites.map((invite) => (
        <View key={invite.id} style={styles.card}>
          <View style={styles.top}>
            <View style={styles.icon}>
              <Mail size={20} color={colors.primary} strokeWidth={2} />
            </View>
            <View style={{ flex: 1 }}>
              <AppText style={styles.title}>You’re invited to {invite.circle_name}</AppText>
              <AppText style={styles.meta}>From @{invite.invited_by_username}</AppText>
            </View>
          </View>
          <View style={styles.buttons}>
            <Pressable
              style={[styles.btn, styles.join]}
              onPress={() => answer(invite, true)}
              disabled={busy !== null}
              accessibilityRole="button"
              accessibilityLabel={`Join ${invite.circle_name}`}
            >
              <SunsetFill />
              {busy === invite.id ? (
                <LoadingDots />
              ) : (
                <AppText style={styles.joinText}>Join</AppText>
              )}
            </Pressable>
            <Pressable
              style={[styles.btn, styles.decline]}
              onPress={() => answer(invite, false)}
              disabled={busy !== null}
              accessibilityRole="button"
              accessibilityLabel={`Decline the invite to ${invite.circle_name}`}
            >
              <AppText style={styles.declineText}>Not now</AppText>
            </Pressable>
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = themed(() => StyleSheet.create({
  wrap: { gap: spacing.sm, marginBottom: spacing.md },
  card: { ...cardSurface, borderRadius: radius.lg, padding: spacing.md, borderWidth: 1.5, borderColor: colors.primary },
  top: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  icon: { width: 42, height: 42, borderRadius: 21, backgroundColor: colors.primaryTint, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 16, lineHeight: 21, fontFamily: fonts.bold, color: colors.text },
  meta: { fontSize: 13, lineHeight: 18, color: colors.textMuted },
  buttons: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },
  btn: { flex: 1, height: 42, borderRadius: radius.full, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  join: { backgroundColor: colors.primary },
  joinText: { fontSize: 15, lineHeight: 20, fontFamily: fonts.bold, color: colors.textInverse },
  decline: { borderWidth: 1, borderColor: colors.border },
  declineText: { fontSize: 15, lineHeight: 20, fontFamily: fonts.semibold, color: colors.textMuted },
}));
