// The circle's Plans: trips and gatherings, coming up first, then past ones.

import { Pressable, View } from 'react-native';

import { router } from 'expo-router';
import { Image } from 'expo-image';
import { CalendarHeart, Plane, Plus } from 'lucide-react-native';

import { AppText } from '@/components/ui/AppText';
import { useTrips } from '@/hooks/trips/useTrips';
import { colors } from '@/theme/colors';
import { plansTabStyles as styles } from '@/styles/circles/plansTabStyles';
import { formatTripDates, tripPhase } from '@/utils/trips/tripDates';
import { shortTime } from '@/components/trips/ScheduleSheet';

import type { Circle } from '@/types/circle';
import type { Trip } from '@/types/trip';

type Props = {
  circle: Circle;
};

function planMeta(plan: Trip) {
  if (plan.kind === 'gathering') {
    const going = plan.attendees?.filter((a) => a.rsvp === 'going').length ?? 0;
    return [
      formatTripDates(plan),
      shortTime(plan.start_time ?? null),
      plan.destination_name,
      going ? `${going} going` : null,
    ]
      .filter(Boolean)
      .join(' · ');
  }
  return [formatTripDates(plan), plan.destination_name].filter(Boolean).join(' · ');
}

function PlanRow({ plan }: { plan: Trip }) {
  const gathering = plan.kind === 'gathering';
  const cover = plan.preview_photos?.find((photo) => !!photo.image)?.image;
  const Icon = gathering ? CalendarHeart : Plane;

  return (
    <Pressable
      accessibilityRole="button"
      style={styles.row}
      onPress={() => router.push(`/circles/${plan.circle}/trips/${plan.id}`)}
    >
      <View style={[styles.icon, { backgroundColor: gathering ? colors.warning : colors.sunset[0] }]}>
        {cover ? (
          <Image source={{ uri: cover }} style={styles.cover} contentFit="cover" />
        ) : (
          <Icon size={22} strokeWidth={1.6} color={colors.onImage} />
        )}
      </View>
      <View style={{ flex: 1 }}>
        <AppText style={styles.title} numberOfLines={1}>
          {plan.title}
        </AppText>
        <AppText style={styles.meta} numberOfLines={1}>
          {planMeta(plan)}
        </AppText>
      </View>
      <View style={[styles.badge, gathering ? styles.badgeGathering : styles.badgeTrip]}>
        <AppText style={[styles.badgeText, { color: gathering ? colors.warning : colors.accent }]}>
          {gathering ? 'Gathering' : 'Trip'}
        </AppText>
      </View>
    </Pressable>
  );
}

export function CircleTripsTab({ circle }: Props) {
  const { data: plans = [], isLoading } = useTrips(circle.id);

  const upcoming = plans
    .filter((plan) => tripPhase(plan) !== 'past')
    .sort((a, b) => a.start_date.localeCompare(b.start_date));
  const past = plans
    .filter((plan) => tripPhase(plan) === 'past')
    .sort((a, b) => b.start_date.localeCompare(a.start_date));

  return (
    <View style={styles.container}>
      <View style={styles.actions}>
        <Pressable
          accessibilityRole="button"
          style={styles.action}
          onPress={() => router.push({ pathname: '/circles/[id]/add-trip', params: { id: String(circle.id) } })}
        >
          <Plus size={16} color={colors.primary} />
          <AppText style={styles.actionText}>Plan a trip</AppText>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          style={styles.action}
          onPress={() =>
            router.push({ pathname: '/circles/[id]/add-gathering', params: { id: String(circle.id) } })
          }
        >
          <Plus size={16} color={colors.primary} />
          <AppText style={styles.actionText}>Plan a gathering</AppText>
        </Pressable>
      </View>

      {isLoading && <AppText style={styles.meta}>Loading plans…</AppText>}

      {!isLoading && plans.length === 0 && (
        <View style={styles.empty}>
          <AppText style={styles.title}>Nothing planned yet</AppText>
          <AppText style={[styles.meta, { textAlign: 'center' }]}>
            Plan a trip, or a gathering like Friendsgiving or a birthday.
          </AppText>
        </View>
      )}

      {upcoming.length > 0 && <AppText style={styles.section}>Coming up</AppText>}
      {upcoming.map((plan) => (
        <PlanRow key={plan.id} plan={plan} />
      ))}

      {past.length > 0 && <AppText style={styles.section}>Past</AppText>}
      {past.map((plan) => (
        <PlanRow key={plan.id} plan={plan} />
      ))}
    </View>
  );
}
