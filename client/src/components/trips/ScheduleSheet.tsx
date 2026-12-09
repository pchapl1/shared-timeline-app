// Put an idea on a day of the trip, with an optional time.

import { useEffect, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';

import { eachDayOfInterval, format, parseISO } from 'date-fns';
import DateTimePickerModal from 'react-native-modal-datetime-picker';

import { AppButton } from '@/components/ui/AppButton';
import { AppText } from '@/components/ui/AppText';
import { Sheet } from '@/components/trips/TripAddSheets';
import { tripPageStyles as styles } from '@/styles/trips/tripPageStyles';
import { ideaStyles } from '@/styles/trips/ideaStyles';

import type { Trip } from '@/types/trip';

type Props = {
  visible: boolean;
  trip: Pick<Trip, 'start_date' | 'end_date'>;
  date: string | null;
  time: string | null;
  saving: boolean;
  onClose: () => void;
  onSave: (date: string | null, time: string | null) => void;
};

export function shortTime(time: string | null) {
  if (!time) return null;
  const [h, m] = time.split(':').map(Number);
  return format(new Date(2000, 0, 1, h, m), 'h:mm a');
}

export function ScheduleSheet({ visible, trip, date, time, saving, onClose, onSave }: Props) {
  const [day, setDay] = useState<string | null>(date);
  const [at, setAt] = useState<string | null>(time);
  const [pickingTime, setPickingTime] = useState(false);

  useEffect(() => {
    if (visible) {
      setDay(date);
      setAt(time);
    }
  }, [visible, date, time]);

  const start = parseISO(trip.start_date);
  const end = trip.end_date ? parseISO(trip.end_date) : start;
  const days = eachDayOfInterval({ start, end: end < start ? start : end }).slice(0, 60);

  return (
    <Sheet visible={visible} title="Schedule it" onClose={onClose}>
      <AppText style={styles.label}>Day</AppText>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }}>
        <View style={[styles.chips, { flexWrap: 'nowrap' }]}>
          {days.map((value) => {
            const key = format(value, 'yyyy-MM-dd');
            const selected = key === day;
            return (
              <Pressable
                key={key}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                style={[styles.chip, selected && styles.chipSelected]}
                onPress={() => setDay(key)}
              >
                <AppText style={[styles.chipText, selected && styles.chipTextSelected]}>
                  {format(value, 'EEE d')}
                </AppText>
              </Pressable>
            );
          })}
        </View>
      </ScrollView>

      <AppText style={styles.label}>Time (optional)</AppText>
      <View style={styles.chips}>
        <Pressable
          accessibilityRole="button"
          style={[styles.chip, at && styles.chipSelected]}
          onPress={() => setPickingTime(true)}
        >
          <AppText style={[styles.chipText, at && styles.chipTextSelected]}>
            {shortTime(at) ?? 'Pick a time'}
          </AppText>
        </Pressable>
        {!!at && (
          <Pressable accessibilityRole="button" style={styles.chip} onPress={() => setAt(null)}>
            <AppText style={styles.chipText}>Any time</AppText>
          </Pressable>
        )}
      </View>

      <AppButton
        title={saving ? 'Saving…' : 'Save'}
        disabled={saving || !day}
        onPress={() => onSave(day, at)}
        style={styles.saveButton}
      />
      {!!date && (
        <Pressable
          accessibilityRole="button"
          style={ideaStyles.linkButton}
          onPress={() => onSave(null, null)}
        >
          <AppText style={ideaStyles.linkButtonText}>Take it off the itinerary</AppText>
        </Pressable>
      )}

      <DateTimePickerModal
        isVisible={pickingTime}
        mode="time"
        date={at ? new Date(`2000-01-01T${at}`) : new Date(2000, 0, 1, 12, 0)}
        onConfirm={(value) => {
          setAt(format(value, 'HH:mm'));
          setPickingTime(false);
        }}
        onCancel={() => setPickingTime(false)}
      />
    </Sheet>
  );
}
