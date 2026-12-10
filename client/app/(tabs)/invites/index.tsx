// Invites to circles that are waiting for you. Uses the same page look as
// Settings (back link, title, cards) instead of the old dark list.

import { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { router, useFocusEffect } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { formatDistanceToNow } from 'date-fns';

import { BackLink } from '@/components/me/PageBits';
import { AppText } from '@/components/ui/AppText';
import { SunsetFill } from '@/components/ui/SunsetFill';
import { useInvites } from '@/context/InviteContext';
import { acceptCircleInvite, declineCircleInvite, getPendingCircleInvites } from '@/services/api';
import { meStyles } from '@/styles/me/meStyles';
import { colors } from '@/theme/colors';
import { fonts } from '@/theme/typography';
import { themed } from '@/theme/scheme';
import { cardSurface } from '@/theme/surfaces';
import { LoadingScreen } from '@/components/ui/loading';
import { LoadingDots } from '@/components/ui/loading';

type Invite = {
  id: number;
  circle: number;
  circle_name: string;
  invited_by_username: string;
  status: string;
  created_at?: string;
};

export default function InvitesScreen() {
  const [invites, setInvites] = useState<Invite[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<number | null>(null);
  const { refreshInviteCount } = useInvites();
  const queryClient = useQueryClient();

  const load = useCallback(async () => {
    try {
      const data: Invite[] = await getPendingCircleInvites();
      setInvites(data.filter((i) => i.status?.toLowerCase() === 'pending'));
    } catch {
      // Leave the list as it was; pull back in to retry.
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  async function answer(invite: Invite, yes: boolean) {
    setBusy(invite.id);
    try {
      if (yes) await acceptCircleInvite(invite.id);
      else await declineCircleInvite(invite.id);
      setInvites((list) => list.filter((i) => i.id !== invite.id));
      refreshInviteCount().catch(() => {});
      if (yes) {
        await queryClient.invalidateQueries({ queryKey: ['circles'] });
        router.replace({ pathname: '/circles/[id]', params: { id: String(invite.circle) } } as never);
      }
    } catch {
      Alert.alert('That didn’t work', 'Check your connection and try again.');
    } finally {
      setBusy(null);
    }
  }

  return (
    <ScrollView style={meStyles.page} contentContainerStyle={meStyles.pageContent}>
      <BackLink label="Back" />
      <AppText style={meStyles.pageTitle}>Invites</AppText>

      {loading ? (
        <LoadingScreen variant="rows" style={{ marginTop: 16 }} />
      ) : invites.length === 0 ? (
        <View style={styles.empty}>
          <AppText style={styles.emptyTitle}>No invites right now</AppText>
          <AppText style={styles.emptyText}>
            When someone invites you to a circle by username, it shows up here.
          </AppText>
          <Pressable accessibilityRole="button" onPress={() => router.push('/join' as never)}>
            <AppText style={styles.link}>Have an invite code?</AppText>
          </Pressable>
        </View>
      ) : (
        invites.map((invite) => (
          <View key={invite.id} style={styles.card}>
            <View style={styles.badge}>
              <AppText style={styles.badgeText}>{invite.circle_name.slice(0, 1).toUpperCase()}</AppText>
            </View>
            <AppText style={styles.name}>{invite.circle_name}</AppText>
            <AppText style={styles.meta}>
              @{invite.invited_by_username} invited you
              {invite.created_at
                ? ` · ${formatDistanceToNow(new Date(invite.created_at), { addSuffix: true })}`
                : ''}
            </AppText>
            <AppText style={styles.what}>
              You’ll see the circle’s whole timeline and can add your own memories.
            </AppText>

            <View style={styles.buttons}>
              <Pressable
                accessibilityRole="button"
                disabled={busy === invite.id}
                style={styles.decline}
                onPress={() => answer(invite, false)}
              >
                <AppText style={styles.declineText}>Not now</AppText>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                disabled={busy === invite.id}
                style={styles.accept}
                onPress={() => answer(invite, true)}
              >
                <SunsetFill />
                {busy === invite.id ? (
                  <LoadingDots />
                ) : (
                  <AppText style={styles.acceptText}>Join circle</AppText>
                )}
              </Pressable>
            </View>
          </View>
        ))
      )}
    </ScrollView>
  );
}

const styles = themed(() =>
  StyleSheet.create({
    card: { ...cardSurface, borderRadius: 20, padding: 18, marginTop: 12 },
    badge: {
      width: 48,
      height: 48,
      borderRadius: 24,
      backgroundColor: colors.surfaceMuted,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 12,
    },
    badgeText: { fontSize: 20, fontFamily: fonts.bold, color: colors.primary },
    name: { fontSize: 20, fontFamily: fonts.bold, color: colors.text },
    meta: { fontSize: 13, color: colors.textMuted, marginTop: 2 },
    what: { fontSize: 14, color: colors.textSubtle, marginTop: 10, lineHeight: 19 },
    buttons: { flexDirection: 'row', gap: 10, marginTop: 16 },
    decline: {
      flex: 1,
      height: 46,
      borderRadius: 23,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: 'center',
      justifyContent: 'center',
    },
    declineText: { fontSize: 15, fontFamily: fonts.semibold, color: colors.textMuted },
    accept: {
      flex: 1.4,
      height: 46,
      borderRadius: 23,
      overflow: 'hidden',
      alignItems: 'center',
      justifyContent: 'center',
    },
    acceptText: { fontSize: 15, fontFamily: fonts.bold, color: colors.textInverse },
    empty: { ...cardSurface, borderRadius: 20, padding: 20, marginTop: 12 },
    emptyTitle: { fontSize: 17, fontFamily: fonts.bold, color: colors.text },
    emptyText: { fontSize: 14, color: colors.textMuted, marginTop: 4, lineHeight: 19 },
    link: { fontSize: 14, fontFamily: fonts.bold, color: colors.primary, marginTop: 12 },
  })
);
