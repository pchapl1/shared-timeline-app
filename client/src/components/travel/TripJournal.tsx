// Your travel journal for one trip: the towns you passed through each day,
// from background location. Only you see it.

import { Alert, View } from 'react-native';
import { format, parseISO } from 'date-fns';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { AppText } from '@/components/ui/AppText';
import { api } from '@/services/api';
import { visaStyles as styles } from '@/styles/travel/visaStyles';
import { colors } from '@/theme/colors';
import { canUse } from '@/utils/plus/plus';

type Stop = { place: string; country: string; latitude: number; longitude: number; from: string; until: string };
type Journal = { trip: number; km: number; days: { date: string; km: number; stops: Stop[] }[] };

const miles = (km: number) => Math.round(km * 0.621371);

export function TripJournal({ tripId, style }: { tripId: number; style?: object }) {
  const qc = useQueryClient();
  const { data } = useQuery({
    queryKey: ['journal', tripId],
    queryFn: async () => (await api.get<Journal>('/journal/', { params: { trip: tripId } })).data,
    enabled: canUse('travel_journal') && !!tripId,
  });
  const forget = useMutation({
    mutationFn: () => api.delete('/journal/', { params: { trip: tripId } }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['journal', tripId] }),
  });

  if (!data?.days.length) return null;

  function confirmForget() {
    Alert.alert('Clear this journal?', 'The towns and routes for this trip are deleted. Your memories stay.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Clear', style: 'destructive', onPress: () => forget.mutate() },
    ]);
  }

  return (
    <View style={[styles.card, style]}>
      <View style={styles.between}>
        <AppText style={styles.label}>YOUR JOURNAL · ONLY YOU</AppText>
        <AppText style={styles.meta}>{miles(data.km).toLocaleString()} mi</AppText>
      </View>
      {data.days.map((d) => {
        const towns = d.stops.map((s) => s.place).filter((p, i, a) => p && a.indexOf(p) === i);
        return (
          <View key={d.date} style={{ marginTop: 10 }}>
            <AppText style={styles.title}>
              {format(parseISO(d.date), 'EEE, MMM d')}
              {d.km >= 1 ? <AppText style={styles.meta}>{`  ·  ${miles(d.km)} mi`}</AppText> : null}
            </AppText>
            <AppText style={styles.body}>{towns.length ? towns.join(' → ') : 'Around town'}</AppText>
          </View>
        );
      })}
      <AppText style={[styles.note, { color: colors.textSubtle }]} onPress={confirmForget}>
        Clear this journal
      </AppText>
    </View>
  );
}
