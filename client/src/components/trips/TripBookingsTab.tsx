// Bookings as a day-by-day itinerary, with chips to show one type.

import { useState } from 'react';
import { Alert, Pressable, View } from 'react-native';

import { Plus } from 'lucide-react-native';
import { format, parseISO } from 'date-fns';

import { AppText } from '@/components/ui/AppText';
import { bookingKindPlurals, bookingKinds } from '@/components/trips/tripPlanningMeta';
import { colors } from '@/theme/colors';
import { tripPageStyles as styles } from '@/styles/trips/tripPageStyles';

import type { TripBooking, TripBookingKind } from '@/types/trip';

type Props = {
  bookings: TripBooking[];
  onAdd: () => void;
  onDelete: (booking: TripBooking) => void;
};

function shortTime(time: string | null) {
  if (!time) return null;
  const [h, m] = time.split(':').map(Number);
  return format(new Date(2000, 0, 1, h, m), 'h:mm a');
}

function bookingDetails(booking: TripBooking) {
  const range =
    booking.date && booking.end_date
      ? `until ${format(parseISO(booking.end_date), 'MMM d')}`
      : null;

  return [
    shortTime(booking.time),
    range,
    booking.confirmation ? `Conf. ${booking.confirmation}` : null,
  ]
    .filter(Boolean)
    .join(' · ');
}

export function TripBookingsTab({ bookings, onAdd, onDelete }: Props) {
  const [filter, setFilter] = useState<TripBookingKind | 'all'>('all');

  const kindsPresent = (Object.keys(bookingKinds) as TripBookingKind[]).filter((kind) =>
    bookings.some((booking) => booking.kind === kind)
  );

  const visible = bookings.filter((booking) => filter === 'all' || booking.kind === filter);

  // Group by day, soonest first; bookings without a date go last.
  const days = new Map<string, TripBooking[]>();
  for (const booking of visible) {
    const key = booking.date ?? 'none';
    days.set(key, [...(days.get(key) ?? []), booking]);
  }
  const dayKeys = [...days.keys()].sort((a, b) =>
    a === 'none' ? 1 : b === 'none' ? -1 : a.localeCompare(b)
  );

  function confirmDelete(booking: TripBooking) {
    Alert.alert('Remove booking', `Remove "${booking.title}"?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: () => onDelete(booking) },
    ]);
  }

  const chips: { key: TripBookingKind | 'all'; label: string }[] = [
    { key: 'all', label: 'All' },
    ...kindsPresent.map((kind) => ({ key: kind, label: bookingKindPlurals[kind] })),
  ];

  return (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <AppText style={styles.sectionHint}>
          Flights, lodging, cars and tickets you've locked in.
        </AppText>
        <Pressable accessibilityRole="button" style={styles.addButton} onPress={onAdd}>
          <Plus size={16} strokeWidth={2.4} color={colors.textInverse} />
          <AppText style={styles.addButtonText}>Add booking</AppText>
        </Pressable>
      </View>

      {bookings.length === 0 ? (
        <View style={styles.empty}>
          <AppText style={styles.emptyTitle}>Nothing booked yet</AppText>
          <AppText style={styles.emptyText}>
            Add a booking, or pick a screenshot of the confirmation and the app fills it in.
          </AppText>
        </View>
      ) : (
        <>
          {kindsPresent.length > 1 && (
            <View style={styles.chips}>
              {chips.map((chip) => {
                const selected = chip.key === filter;
                return (
                  <Pressable
                    key={chip.key}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    style={[styles.chip, selected && styles.chipSelected]}
                    onPress={() => setFilter(chip.key)}
                  >
                    <AppText style={[styles.chipText, selected && styles.chipTextSelected]}>
                      {chip.label}
                    </AppText>
                  </Pressable>
                );
              })}
            </View>
          )}

          {dayKeys.map((day) => (
            <View key={day}>
              <AppText style={styles.dayLabel}>
                {day === 'none' ? 'No date yet' : format(parseISO(day), 'EEE, MMM d')}
              </AppText>

              {days.get(day)!.map((booking) => {
                const meta = bookingKinds[booking.kind] ?? bookingKinds.other;
                const Icon = meta.icon;
                const details = bookingDetails(booking);

                return (
                  <Pressable
                    key={booking.id}
                    style={styles.row}
                    onLongPress={() => confirmDelete(booking)}
                  >
                    <View style={[styles.rowIcon, { backgroundColor: meta.tint }]}>
                      <Icon size={24} strokeWidth={1.6} color={colors.onImage} />
                    </View>

                    <View style={styles.rowText}>
                      <AppText style={styles.rowTitle} numberOfLines={2}>
                        {booking.title}
                      </AppText>
                      <AppText style={styles.rowMeta} numberOfLines={2}>
                        {details || meta.label}
                        {booking.note ? `\n${booking.note}` : ''}
                      </AppText>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          ))}
        </>
      )}
    </View>
  );
}
