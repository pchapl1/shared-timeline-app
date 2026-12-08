// The run of the day: arrive, turkey, dinner, pie contest, games.
// Anyone can add to it. Scheduled ideas show up here too.

import { useState } from 'react';
import { Alert, Pressable, TextInput, View } from 'react-native';

import { format } from 'date-fns';
import DateTimePickerModal from 'react-native-modal-datetime-picker';

import { AppButton } from '@/components/ui/AppButton';
import { AppText } from '@/components/ui/AppText';
import { shortTime } from '@/components/trips/ScheduleSheet';
import { Sheet } from '@/components/trips/TripAddSheets';
import { useCreateTripBooking, useDeleteTripBooking } from '@/hooks/trips/useTripPlanning';
import { colors } from '@/theme/colors';
import { gatheringStyles as styles } from '@/styles/trips/gatheringStyles';
import { tripPageStyles } from '@/styles/trips/tripPageStyles';

import type { Trip, TripBooking, TripIdea } from '@/types/trip';

type Step = { key: string; time: string | null; title: string; note: string; booking?: TripBooking; idea?: TripIdea };

export function GatheringSchedule({
  trip,
  bookings,
  ideas,
  onOpenIdea,
}: {
  trip: Trip;
  bookings: TripBooking[];
  ideas: TripIdea[];
  onOpenIdea: (idea: TripIdea) => void;
}) {
  const create = useCreateTripBooking(trip.id);
  const remove = useDeleteTripBooking(trip.id);
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [note, setNote] = useState('');
  const [time, setTime] = useState<Date | null>(null);
  const [picking, setPicking] = useState(false);

  const steps: Step[] = [
    ...bookings.map((b) => ({ key: `b${b.id}`, time: b.time, title: b.title, note: b.note, booking: b })),
    ...ideas
      .filter((idea) => idea.scheduled_date)
      .map((idea) => ({ key: `i${idea.id}`, time: idea.scheduled_time, title: idea.title, note: idea.place_name, idea })),
  ].sort((a, b) => (a.time ?? '99').localeCompare(b.time ?? '99'));

  function save() {
    if (!title.trim()) return;
    create.mutate(
      {
        trip: trip.id,
        kind: 'event',
        title: title.trim(),
        date: trip.start_date,
        time: time ? format(time, 'HH:mm') : null,
        note: note.trim(),
      },
      {
        onSuccess: () => {
          setOpen(false);
          setTitle('');
          setNote('');
          setTime(null);
        },
        onError: () => Alert.alert('Error', 'Could not add it.'),
      }
    );
  }

  function confirmRemove(step: Step) {
    if (!step.booking) return;
    Alert.alert('Remove from the schedule?', step.title, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: () =>
          remove.mutate(step.booking!.id, {
            onError: () => Alert.alert('Can’t remove this', 'Only the person who added it can remove it.'),
          }),
      },
    ]);
  }

  return (
    <View>
      <View style={styles.card}>
        <AppText style={styles.cardLabel}>Run of the day</AppText>

        {steps.length === 0 && (
          <AppText style={styles.muted}>
            Nothing yet. Add when people arrive, when food is out, games, toasts…
          </AppText>
        )}

        {steps.map((step, index) => (
          <Pressable
            key={step.key}
            style={styles.step}
            onPress={() => step.idea && onOpenIdea(step.idea)}
            onLongPress={() => confirmRemove(step)}
          >
            <View style={styles.stepRail}>
              <View style={styles.stepDot} />
              {index < steps.length - 1 && <View style={styles.stepLine} />}
            </View>
            <View style={styles.stepBody}>
              <AppText style={styles.stepTime}>{shortTime(step.time) ?? 'Any time'}</AppText>
              <AppText style={styles.stepTitle}>{step.title}</AppText>
              {!!step.note && <AppText style={styles.subtle}>{step.note}</AppText>}
            </View>
          </Pressable>
        ))}

        <Pressable accessibilityRole="button" onPress={() => setOpen(true)}>
          <AppText style={styles.link}>+ Add to the schedule</AppText>
        </Pressable>
      </View>

      <Sheet visible={open} title="Add to the schedule" onClose={() => setOpen(false)}>
        <TextInput
          style={tripPageStyles.input}
          placeholder="What happens? e.g. Pie contest"
          placeholderTextColor={colors.textSubtle}
          value={title}
          onChangeText={setTitle}
          autoFocus
        />
        <Pressable style={[tripPageStyles.input, { justifyContent: 'center' }]} onPress={() => setPicking(true)}>
          <AppText style={{ color: time ? colors.text : colors.textSubtle, fontSize: 16 }}>
            {time ? format(time, 'h:mm a') : 'Time'}
          </AppText>
        </Pressable>
        <TextInput
          style={tripPageStyles.input}
          placeholder="Note (optional), e.g. Marco judges"
          placeholderTextColor={colors.textSubtle}
          value={note}
          onChangeText={setNote}
        />
        <AppButton title={create.isPending ? 'Saving…' : 'Add'} disabled={!title.trim()} onPress={save} />
        <DateTimePickerModal
          isVisible={picking}
          mode="time"
          date={time ?? new Date(2000, 0, 1, 17, 0)}
          onConfirm={(value) => {
            setTime(value);
            setPicking(false);
          }}
          onCancel={() => setPicking(false)}
        />
      </Sheet>
    </View>
  );
}
