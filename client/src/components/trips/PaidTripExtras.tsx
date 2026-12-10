// Plus extras that cost money to run: AI day planner and forwarding booking
// emails. Hidden unless switched on (PAID_SERVICES_ON in the app AND on the
// server), so today nobody sees this.

import { useState } from 'react';
import { ActionSheetIOS, Alert, Platform, Pressable, Share, View } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { addDays, differenceInCalendarDays, format, parseISO } from 'date-fns';
import { Mail, Sparkles } from 'lucide-react-native';

import { AppText } from '@/components/ui/AppText';
import { applyDayPlan, getForwardingAddress, getPaidSwitches, planDay } from '@/services/paid';
import { itineraryStyles as local } from '@/styles/trips/itineraryStyles';
import { colors } from '@/theme/colors';
import { featureOn, PAID_SERVICES_ON } from '@/utils/plus/plus';

import type { Trip, TripIdea } from '@/types/trip';

export function PaidTripExtras({ trip, ideas }: { trip: Trip; ideas: TripIdea[] }) {
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);
  const { data: on } = useQuery({ queryKey: ['paid-switches'], queryFn: getPaidSwitches, enabled: PAID_SERVICES_ON });
  const planner = !!on?.ai_day_planner && featureOn('ai_day_planner');
  const email = !!on?.email_bookings && featureOn('email_bookings');
  const { data: address } = useQuery({ queryKey: ['forwarding-address'], queryFn: getForwardingAddress, enabled: email });

  if (!planner && !email) return null;

  const start = parseISO(trip.start_date);
  const days = Array.from(
    { length: Math.min(14, differenceInCalendarDays(parseISO(trip.end_date || trip.start_date), start) + 1) },
    (_, i) => format(addDays(start, i), 'yyyy-MM-dd'),
  );

  async function run(date: string) {
    setBusy(true);
    try {
      const plan = await planDay(trip.id, date);
      if (!plan.stops.length) {
        Alert.alert('Nothing to plan', plan.summary);
        return;
      }
      const names = plan.stops
        .map((s) => `${s.time}  ${ideas.find((i) => i.id === s.idea_id)?.title ?? 'Idea'}\n${s.why}`)
        .join('\n\n');
      Alert.alert(`Plan for ${format(parseISO(date), 'EEE, MMM d')}`, `${plan.summary}\n\n${names}`, [
        { text: 'Not now', style: 'cancel' },
        {
          text: 'Add to itinerary',
          onPress: async () => {
            await applyDayPlan(trip.id, date, plan.stops);
            qc.invalidateQueries({ queryKey: ['tripIdeas', trip.id] });
          },
        },
      ]);
    } catch {
      Alert.alert('Could not plan the day', 'Try again in a moment.');
    } finally {
      setBusy(false);
    }
  }

  function pickDay() {
    const labels = days.map((d) => format(parseISO(d), 'EEE, MMM d'));
    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions(
        { title: 'Which day?', options: [...labels, 'Cancel'], cancelButtonIndex: labels.length },
        (i) => { if (i < labels.length) void run(days[i]); },
      );
    } else {
      void run(days[0]);
    }
  }

  return (
    <View style={{ gap: 8, marginBottom: 12 }}>
      {planner && (
        <Pressable accessibilityRole="button" style={local.dayAction} onPress={pickDay} disabled={busy}>
          <Sparkles size={14} color={colors.primary} />
          <AppText style={local.dayActionText}>{busy ? 'Planning…' : 'Plan a day from hearted ideas'}</AppText>
        </Pressable>
      )}
      {email && address && (
        <Pressable
          accessibilityRole="button"
          style={local.dayAction}
          onPress={() => Share.share({ message: address })}
        >
          <Mail size={14} color={colors.primary} />
          <AppText style={local.dayActionText}>Forward confirmations to {address}</AppText>
        </Pressable>
      )}
    </View>
  );
}
