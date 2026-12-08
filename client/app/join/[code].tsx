// Opened from an invite link (timelines://join/CODE) or a typed code.

import { useState } from 'react';
import { View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';

import { AppButton } from '@/components/ui/AppButton';
import { AppText } from '@/components/ui/AppText';
import { BackLink } from '@/components/me/PageBits';
import { getJoinInfo, joinCircle } from '@/services/circles';
import { meStyles as styles } from '@/styles/me/meStyles';

export default function JoinCircle() {
  const { code } = useLocalSearchParams<{ code: string }>();
  const qc = useQueryClient();
  const [joining, setJoining] = useState(false);
  const { data, isLoading, isError } = useQuery({ queryKey: ['join', code], queryFn: () => getJoinInfo(code) });

  const go = (id: number, trip?: number) =>
    trip
      ? router.replace({ pathname: '/circles/[id]/trips/[tripId]', params: { id: String(id), tripId: String(trip) } })
      : router.replace({ pathname: '/circles/[id]', params: { id: String(id) } });

  async function join() {
    setJoining(true);
    try {
      const r = await joinCircle(code);
      qc.invalidateQueries({ queryKey: ['circles'] });
      qc.invalidateQueries({ queryKey: ['trips'] });
      go(r.circle, r.trip);
    } finally {
      setJoining(false);
    }
  }

  return (
    <View style={styles.page}>
      <View style={styles.pageContent}>
        <BackLink label="Back" />
        {isLoading && <AppText style={styles.note}>Checking the invite…</AppText>}
        {isError && (
          <>
            <AppText style={styles.pageTitle}>This invite has expired</AppText>
            <AppText style={styles.note}>Ask for a new link.</AppText>
          </>
        )}
        {data && (
          <>
            <AppText style={styles.pageTitle}>{data.trip ? `Join the ${data.name} trip?` : `Join ${data.name}?`}</AppText>
            <AppText style={[styles.note, { marginTop: 0, marginBottom: 18, fontSize: 15 }]}>
              {data.trip
                ? `${data.invited_by} invited you to plan this trip together: ideas, bookings and photos. You’ll only see this trip.`
                : `${data.invited_by} invited you. ${data.member_count} ${data.member_count === 1 ? 'person is' : 'people are'} in it. You’ll see everything they’ve shared, and they’ll see what you add.`}
            </AppText>
            {data.already_member ? (
              <AppButton title="You’re already in. Open it" onPress={() => go(data.circle, data.trip)} />
            ) : (
              <AppButton title={joining ? 'Joining…' : data.trip ? 'Join the trip' : `Join ${data.name}`} onPress={join} disabled={joining} />
            )}
          </>
        )}
      </View>
    </View>
  );
}
