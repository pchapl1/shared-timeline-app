// The circle's Plans: Coming up (trips, gatherings and house-sits, as a
// list or a month calendar), Someday (the circle's bucket list) and Past.

import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { router } from 'expo-router';
import { Image } from 'expo-image';
import { CalendarDays, CalendarHeart, House, List, Plane, Plus, Sparkles } from 'lucide-react-native';

import { AppText } from '@/components/ui/AppText';
import { SomedayTab } from '@/components/someday/SomedayTab';
import { SOMEDAY_NAME } from '@/utils/someday/somedayMeta';
import { useTrips } from '@/hooks/trips/useTrips';
import { colors } from '@/theme/colors';
import { plansTabStyles as styles } from '@/styles/circles/plansTabStyles';
import { formatTripDates, tripPhase } from '@/utils/trips/tripDates';
import { shortTime } from '@/components/trips/ScheduleSheet';
import { PlansCalendar } from '@/components/trips/housesit/PlansCalendar';
import { sitStatusColors } from '@/styles/trips/sitStyles';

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
  if (plan.kind === 'housesit') {
    const pets = plan.pets?.map((p) => p.name).join(', ');
    return [formatTripDates(plan), pets || plan.destination_name].filter(Boolean).join(' · ');
  }
  return [formatTripDates(plan), plan.destination_name].filter(Boolean).join(' · ');
}

function badgeFor(plan: Trip) {
  if (plan.kind === 'housesit') {
    const st = sitStatusColors(plan.sit_status);
    return { label: plan.sit_status === 'confirmed' || !plan.sit_status ? 'House-sit' : st.label, color: st.fg, bg: st.bg };
  }
  if (plan.kind === 'gathering') return { label: 'Gathering', color: colors.warning, bg: undefined };
  return { label: 'Trip', color: colors.accent, bg: undefined };
}

function PlanRow({ plan }: { plan: Trip }) {
  const gathering = plan.kind === 'gathering';
  const sit = plan.kind === 'housesit';
  const cover =
    plan.preview_photos?.find((photo) => !!photo.image)?.image ??
    (sit ? plan.pets?.find((p) => p.photo)?.photo ?? plan.sit_photos?.[0]?.image : null);
  const Icon = gathering ? CalendarHeart : sit ? House : Plane;
  const badge = badgeFor(plan);

  return (
    <Pressable
      accessibilityRole="button"
      style={styles.row}
      onPress={() => router.push(`/circles/${plan.circle}/trips/${plan.id}`)}
    >
      <View style={[styles.icon, { backgroundColor: gathering ? colors.warning : sit ? colors.primary : colors.sunset[0] }]}>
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
      <View style={[styles.badge, gathering ? styles.badgeGathering : styles.badgeTrip, badge.bg ? { backgroundColor: badge.bg } : null]}>
        <AppText style={[styles.badgeText, { color: badge.color }]}>{badge.label}</AppText>
      </View>
    </Pressable>
  );
}

type View3 = 'upcoming' | 'someday' | 'past';

const VIEWS: { key: View3; label: string }[] = [
  { key: 'upcoming', label: 'Coming up' },
  { key: 'someday', label: SOMEDAY_NAME },
  { key: 'past', label: 'Past' },
];

export function CircleTripsTab({ circle }: Props) {
  const { data: plans = [], isLoading } = useTrips(circle.id);
  const { data: everyPlan = [] } = useTrips();
  const [view, setView] = useState<View3>('upcoming');
  const [asCalendar, setAsCalendar] = useState(false);
  const hasSits = plans.some((plan) => plan.kind === 'housesit');

  const upcoming = plans
    .filter((plan) => tripPhase(plan) !== 'past' && plan.sit_status !== 'declined')
    .sort((a, b) => a.start_date.localeCompare(b.start_date));
  const past = plans
    .filter((plan) => tripPhase(plan) === 'past')
    .sort((a, b) => b.start_date.localeCompare(a.start_date));

  const switcher = (
    <View style={styles.segments}>
      {VIEWS.map(({ key, label }) => {
        const active = key === view;
        return (
          <Pressable
            key={key}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            style={[styles.segment, active && styles.segmentActive]}
            onPress={() => setView(key)}
          >
            <AppText style={[styles.segmentText, active && styles.segmentTextActive]}>{label}</AppText>
          </Pressable>
        );
      })}
    </View>
  );

  if (view === 'someday') {
    return (
      <View style={styles.container}>
        {switcher}
        <SomedayTab circleId={circle.id} />
      </View>
    );
  }

  const shown = view === 'upcoming' ? upcoming : past;

  return (
    <View style={styles.container}>
      {switcher}
      {view === 'upcoming' && (
      <View style={styles.actions}>
        <Pressable
          accessibilityRole="button"
          style={styles.action}
          onPress={() => router.push({ pathname: '/circles/[id]/add-trip', params: { id: String(circle.id) } })}
        >
          <Plus size={16} color={colors.primary} />
          <AppText style={styles.actionText}>Trip</AppText>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          style={styles.action}
          onPress={() =>
            router.push({ pathname: '/circles/[id]/add-gathering', params: { id: String(circle.id) } })
          }
        >
          <Plus size={16} color={colors.primary} />
          <AppText style={styles.actionText}>Gathering</AppText>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          style={styles.action}
          onPress={() =>
            router.push({ pathname: '/circles/[id]/add-housesit', params: { id: String(circle.id) } })
          }
        >
          <Plus size={16} color={colors.primary} />
          <AppText style={styles.actionText}>House-sit</AppText>
        </Pressable>
      </View>
      )}

      {view === 'upcoming' && (
        <View style={styles.viewRow}>
          <View style={styles.viewToggle}>
            {[
              { key: false, label: 'List', Icon: List },
              { key: true, label: 'Calendar', Icon: CalendarDays },
            ].map(({ key, label, Icon }) => {
              const on = asCalendar === key;
              return (
                <Pressable
                  key={label}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: on }}
                  style={[styles.viewOption, on && styles.viewOptionOn]}
                  onPress={() => setAsCalendar(key)}
                >
                  <Icon size={15} color={on ? colors.text : colors.textMuted} />
                  <AppText style={[styles.viewOptionText, on && styles.viewOptionTextOn]}>{label}</AppText>
                </Pressable>
              );
            })}
          </View>
          {hasSits && (
            <Pressable accessibilityRole="button" style={styles.plannerLink} onPress={() => router.push('/sits')}>
              <Sparkles size={15} color={colors.primary} />
              <AppText style={styles.plannerLinkText}>Sits & planner</AppText>
            </Pressable>
          )}
        </View>
      )}

      {view === 'upcoming' && asCalendar && (
        <PlansCalendar plans={plans} otherPlans={everyPlan.filter((p) => p.circle !== circle.id)} />
      )}

      {isLoading && <AppText style={styles.meta}>Loading plans…</AppText>}

      {!isLoading && plans.length === 0 && (
        <View style={styles.empty}>
          <AppText style={styles.title}>Nothing planned yet</AppText>
          <AppText style={[styles.meta, { textAlign: 'center' }]}>
            Plan a trip, or a gathering like Friendsgiving or a birthday.
          </AppText>
        </View>
      )}

      {!(view === 'upcoming' && asCalendar) && !isLoading && plans.length > 0 && shown.length === 0 && (
        <AppText style={[styles.meta, { marginTop: 16 }]}>
          {view === 'upcoming' ? 'Nothing coming up. Plan something!' : 'No past plans yet.'}
        </AppText>
      )}

      {!(view === 'upcoming' && asCalendar) &&
        shown.map((plan) => <PlanRow key={plan.id} plan={plan} />)}
    </View>
  );
}
