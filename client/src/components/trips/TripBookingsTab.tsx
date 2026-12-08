import { Alert, Pressable, View } from 'react-native';

import { Plus } from 'lucide-react-native';
import { format, parseISO } from 'date-fns';

import { AppText } from '@/components/ui/AppText';
import { bookingKinds } from '@/components/trips/tripPlanningMeta';
import { colors } from '@/theme/colors';
import { tripPageStyles as styles } from '@/styles/trips/tripPageStyles';

import type { TripBooking } from '@/types/trip';

type Props = {
  bookings: TripBooking[];
  onAdd: () => void;
  onDelete: (booking: TripBooking) => void;
};

export function TripBookingsTab({ bookings, onAdd, onDelete }: Props) {
  function confirmDelete(booking: TripBooking) {
    Alert.alert('Remove booking', `Remove "${booking.title}"?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: () => onDelete(booking) },
    ]);
  }

  return (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <AppText style={styles.sectionHint}>
          Flights, stays and tables you've locked in.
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
            Add a booking so you both have the details in one place.
          </AppText>
        </View>
      ) : (
        bookings.map((booking) => {
          const meta = bookingKinds[booking.kind] ?? bookingKinds.other;
          const Icon = meta.icon;
          const details = [
            booking.date ? format(parseISO(booking.date), 'EEE, MMM d') : null,
            booking.confirmation ? `Conf. ${booking.confirmation}` : null,
          ]
            .filter(Boolean)
            .join(' · ');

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
        })
      )}
    </View>
  );
}
