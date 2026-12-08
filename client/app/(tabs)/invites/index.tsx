import { useCallback, useState } from 'react';

import { router, useFocusEffect } from 'expo-router';

import { useInvites } from '../../../src/context/InviteContext';

import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Alert,
} from 'react-native';

import {
  getPendingCircleInvites,
  acceptCircleInvite,
  declineCircleInvite,
} from '../../../src/services/api';
import { colors } from '@/theme/colors';
import { themed } from '@/theme/scheme';
import { cardSurface } from '@/theme/surfaces';

type Invite = {
  id: number;
  circle_name: string;
  invited_by_username: string;
  status: string;
};

export default function InvitesScreen() {
  const [invites, setInvites] = useState<Invite[]>([]);
  const [loading, setLoading] = useState(true);
  const { refreshInviteCount } = useInvites();

  useFocusEffect(
    useCallback(() => {
      fetchInvites();
    }, [])
  );

  async function fetchInvites() {
    try {
      setLoading(true);

      const data = await getPendingCircleInvites();

      const pendingInvites = data.filter(
        (invite: Invite) =>
          invite.status?.toLowerCase() === 'pending'
      );

      setInvites(pendingInvites);
    } catch (error) {
      console.log(error);
    } finally {
      setLoading(false);
    }
  }

  async function handleAccept(inviteId: number) {
    try {
      await acceptCircleInvite(inviteId);

      await fetchInvites();

      await refreshInviteCount();

      Alert.alert('Success', 'Invite accepted.');

      router.replace('/(tabs)/circles');
    } catch (error) {
      console.log(error);

      Alert.alert('Error', 'Could not accept invite.');
    }
  }

  async function handleDecline(inviteId: number) {
    try {
      await declineCircleInvite(inviteId);

      await fetchInvites();

      await refreshInviteCount();

      Alert.alert('Invite declined');
    } catch (error) {
      console.log(error);

      Alert.alert('Error', 'Could not decline invite.');
    }
  }

  if (loading) {
    return (
      <View style={styles.container}>
        <Text style={styles.loadingText}>
          Loading invites...
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>
        Pending Invites
      </Text>

      <FlatList
        data={invites}
        keyExtractor={(item) => item.id.toString()}
        ListEmptyComponent={
          <Text style={styles.emptyText}>
            No pending invites.
          </Text>
        }
        renderItem={({ item }) => (
          <View style={styles.card}>
            <Text style={styles.circleName}>
              {item.circle_name}
            </Text>

            <Text style={styles.invitedBy}>
              Invited by {item.invited_by_username}
            </Text>

            <View style={styles.buttonRow}>
              <TouchableOpacity
                style={styles.acceptButton}
                onPress={() => handleAccept(item.id)}
              >
                <Text style={styles.buttonText}>
                  Accept
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.declineButton}
                onPress={() => handleDecline(item.id)}
              >
                <Text style={styles.buttonText}>
                  Decline
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      />
    </View>
  );
}

const styles = themed(() => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    paddingTop: 80,
    paddingHorizontal: 24,
  },

  title: {
    color: colors.text,
    fontSize: 32,
    fontWeight: '700',
    marginBottom: 24,
  },

  loadingText: {
    color: colors.text,
    textAlign: 'center',
    marginTop: 40,
  },

  emptyText: {
    color: colors.textMuted,
    textAlign: 'center',
    marginTop: 40,
  },

  card: {
    ...cardSurface,
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
  },

  circleName: {
    color: colors.text,
    fontSize: 20,
    fontWeight: '600',
    marginBottom: 8,
  },

  invitedBy: {
    color: colors.textMuted,
    marginBottom: 16,
  },

  buttonRow: {
    flexDirection: 'row',
    gap: 12,
  },

  acceptButton: {
    flex: 1,
    backgroundColor: colors.success,
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },

  declineButton: {
    flex: 1,
    backgroundColor: colors.danger,
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },

  buttonText: {
    color: colors.onImage,
    fontWeight: '600',
  },
}));