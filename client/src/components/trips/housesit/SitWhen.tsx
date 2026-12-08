// Arrival and departure: a day and a time each. A blank time reads
// "Time to be agreed", as TrustedHousesitters says it, because times
// usually get settled with the pet parent close to the sit.

import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { format } from 'date-fns';
import DateTimePickerModal from 'react-native-modal-datetime-picker';

import { AppText } from '@/components/ui/AppText';
import { shortTime } from '@/components/trips/ScheduleSheet';
import { sitStyles as styles } from '@/styles/trips/sitStyles';

export type SitWhenValue = {
  start: Date;
  end: Date;
  arrival: string | null; // "HH:mm"
  departure: string | null;
};

type Picking = 'start' | 'end' | 'arrival' | 'departure' | null;

export function SitWhen({ value, onChange }: { value: SitWhenValue; onChange: (v: SitWhenValue) => void }) {
  const [picking, setPicking] = useState<Picking>(null);

  const row = (label: string, day: Date, time: string | null, dayKey: Picking, timeKey: 'arrival' | 'departure') => (
    <View style={styles.whenRow}>
      <AppText style={styles.whenLabel}>{label}</AppText>
      <View style={styles.whenChips}>
        <Pressable accessibilityRole="button" accessibilityLabel={`${label} day`} style={styles.whenChip} onPress={() => setPicking(dayKey)}>
          <AppText style={styles.whenChipText}>{format(day, 'EEE MMM d')}</AppText>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${label} time`}
          style={[styles.whenChip, !time && styles.whenChipOpen]}
          onPress={() => setPicking(timeKey)}
        >
          <AppText style={[styles.whenChipText, !time && styles.whenChipOpenText]}>
            {shortTime(time) ?? 'Time to be agreed'}
          </AppText>
        </Pressable>
        {time ? (
          <Pressable accessibilityRole="button" accessibilityLabel={`Clear ${label.toLowerCase()} time`} hitSlop={8} onPress={() => onChange({ ...value, [timeKey]: null })}>
            <AppText style={styles.whenClear}>Clear</AppText>
          </Pressable>
        ) : null}
      </View>
    </View>
  );

  const isTime = picking === 'arrival' || picking === 'departure';
  const current = isTime
    ? value[picking] ? new Date(`2000-01-01T${value[picking]}`) : new Date(2000, 0, 1, picking === 'arrival' ? 15 : 11, 0)
    : picking === 'end' ? value.end : value.start;

  return (
    <View>
      {row('Arrive', value.start, value.arrival, 'start', 'arrival')}
      {row('Leave', value.end, value.departure, 'end', 'departure')}
      <DateTimePickerModal
        isVisible={picking != null}
        mode={isTime ? 'time' : 'date'}
        date={current}
        minimumDate={picking === 'end' ? value.start : undefined}
        onConfirm={(d) => {
          const next = { ...value };
          if (picking === 'start') {
            next.start = d;
            if (next.end < d) next.end = d;
          } else if (picking === 'end') next.end = d;
          else if (picking) next[picking] = format(d, 'HH:mm');
          setPicking(null);
          onChange(next);
        }}
        onCancel={() => setPicking(null)}
      />
    </View>
  );
}
