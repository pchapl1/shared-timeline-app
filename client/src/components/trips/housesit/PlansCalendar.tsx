// The shared calendar on Plans (Phillip's pick, Dec 8): a month grid with
// every trip, gathering and house-sit coloured in, so the gaps between sits
// show at a glance. Plans from your other circles show in grey: you're busy
// then too. Tap a day to see what's on it.

import { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';

import { router } from 'expo-router';
import {
  addDays,
  addMonths,
  differenceInCalendarDays,
  endOfMonth,
  format,
  isSameDay,
  isSameMonth,
  parseISO,
  startOfMonth,
  startOfWeek,
} from 'date-fns';
import { ChevronLeft, ChevronRight } from 'lucide-react-native';

import { AppText } from '@/components/ui/AppText';
import { colors, withAlpha } from '@/theme/colors';
import { sitStyles as styles } from '@/styles/trips/sitStyles';
import { formatTripDates } from '@/utils/trips/tripDates';

import type { Trip } from '@/types/trip';

export function planColor(plan: Trip, mine = true) {
  if (!mine) return colors.textSubtle;
  if (plan.kind === 'housesit') return plan.sit_status === 'applied' ? withAlpha(colors.primary, 0.45) : colors.primary;
  if (plan.kind === 'gathering') return colors.warning;
  return colors.accent;
}

function kindLabel(plan: Trip) {
  if (plan.kind === 'housesit') return plan.sit_status === 'applied' ? 'Applied sit' : 'House-sit';
  return plan.kind === 'gathering' ? 'Gathering' : 'Trip';
}

const covers = (plan: Trip, day: Date) => {
  const start = parseISO(plan.start_date);
  const end = parseISO(plan.end_date ?? plan.start_date);
  return differenceInCalendarDays(day, start) >= 0 && differenceInCalendarDays(end, day) >= 0;
};

type Props = { plans: Trip[]; otherPlans?: Trip[]; startMonth?: Date };

export function PlansCalendar({ plans, otherPlans = [], startMonth }: Props) {
  const [month, setMonth] = useState(() => startOfMonth(startMonth ?? new Date()));
  const [picked, setPicked] = useState<Date | null>(null);
  const today = new Date();

  const all = useMemo(
    () => [
      ...plans.filter((p) => p.sit_status !== 'declined').map((p) => ({ plan: p, mine: true })),
      ...otherPlans.filter((p) => p.sit_status !== 'declined').map((p) => ({ plan: p, mine: false })),
    ],
    [plans, otherPlans]
  );

  const first = startOfWeek(startOfMonth(month));
  const last = endOfMonth(month);
  const weeks: Date[][] = [];
  for (let d = first; d <= last || weeks[weeks.length - 1]?.length < 7; d = addDays(d, 1)) {
    if (!weeks.length || weeks[weeks.length - 1].length === 7) weeks.push([]);
    weeks[weeks.length - 1].push(d);
    if (weeks.length > 6) break;
  }

  const inMonth = all
    .filter(({ plan }) => {
      const s = parseISO(plan.start_date);
      const e = parseISO(plan.end_date ?? plan.start_date);
      return s <= last && e >= startOfMonth(month);
    })
    .filter(({ plan }) => !picked || covers(plan, picked))
    .sort((a, b) => a.plan.start_date.localeCompare(b.plan.start_date));

  return (
    <View>
      <View style={styles.calHeader}>
        <Pressable accessibilityRole="button" accessibilityLabel="Previous month" style={styles.calArrow} onPress={() => { setMonth(addMonths(month, -1)); setPicked(null); }}>
          <ChevronLeft size={20} color={colors.text} />
        </Pressable>
        <AppText style={styles.calMonth}>{format(month, 'MMMM yyyy')}</AppText>
        <Pressable accessibilityRole="button" accessibilityLabel="Next month" style={styles.calArrow} onPress={() => { setMonth(addMonths(month, 1)); setPicked(null); }}>
          <ChevronRight size={20} color={colors.text} />
        </Pressable>
      </View>

      <View style={styles.calWeek}>
        {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
          <AppText key={i} style={styles.calDow}>{d}</AppText>
        ))}
      </View>

      {weeks.map((week, wi) => (
        <View key={wi} style={styles.calWeek}>
          {week.map((day) => {
            const on = all.filter(({ plan }) => covers(plan, day));
            // Applied sits only get a dot: the day is still free until one is confirmed.
            const firm = on.filter((o) => o.plan.sit_status !== 'applied');
            const lead = firm.find((o) => o.mine) ?? firm[0];
            const out = !isSameMonth(day, month);
            const isPicked = picked && isSameDay(day, picked);
            return (
              <Pressable
                key={day.toISOString()}
                accessibilityRole="button"
                accessibilityLabel={`${format(day, 'EEEE MMMM d')}${on.length ? `, ${on.map((o) => o.plan.title).join(', ')}` : ', free'}`}
                style={[styles.calCell, out && { opacity: 0.35 }]}
                onPress={() => setPicked(isPicked ? null : day)}
              >
                <View
                  style={[
                    styles.calDay,
                    lead && { backgroundColor: withAlpha(lead.mine ? planColor(lead.plan) : colors.textSubtle, lead.mine ? 0.3 : 0.18) },
                    isSameDay(day, today) && styles.calToday,
                    isPicked && { borderWidth: 2, borderColor: colors.primary },
                  ]}
                >
                  <AppText style={styles.calDayText}>{format(day, 'd')}</AppText>
                  <View style={styles.calDots}>
                    {on.slice(0, 3).map(({ plan, mine: m }) => (
                      <View key={plan.id} style={[styles.calDot, { backgroundColor: planColor(plan, m) }]} />
                    ))}
                  </View>
                </View>
              </Pressable>
            );
          })}
        </View>
      ))}

      <View style={styles.calLegend}>
        {[
          ['House-sit', colors.primary],
          ['Applied', withAlpha(colors.primary, 0.45)],
          ['Trip', colors.accent],
          ['Gathering', colors.warning],
          ...(otherPlans.length ? [['Other circles', colors.textSubtle]] : []),
        ].map(([label, color]) => (
          <View key={label} style={styles.calLegendItem}>
            <View style={[styles.calDot, { backgroundColor: color }]} />
            <AppText style={styles.calLegendText}>{label}</AppText>
          </View>
        ))}
      </View>

      <View style={styles.calList}>
        {picked && (
          <AppText style={styles.hint}>
            {format(picked, 'EEEE, MMM d')}{inMonth.length ? '' : ': nothing on. Free for a sit.'}
          </AppText>
        )}
        {!picked && inMonth.length === 0 && <AppText style={styles.hint}>Nothing planned this month.</AppText>}
        {inMonth.map(({ plan, mine }) => (
          <Pressable
            key={plan.id}
            accessibilityRole="button"
            style={styles.calPlan}
            onPress={() => router.push(`/circles/${plan.circle}/trips/${plan.id}`)}
          >
            <View style={[styles.calPlanBar, { backgroundColor: planColor(plan, mine) }]} />
            <View style={{ flex: 1 }}>
              <AppText style={styles.calPlanTitle} numberOfLines={1}>{plan.title}</AppText>
              <AppText style={styles.calPlanMeta} numberOfLines={1}>
                {[kindLabel(plan), formatTripDates(plan), plan.pets?.length ? plan.pets.map((p) => p.name).join(', ') : null]
                  .filter(Boolean)
                  .join(' · ')}
              </AppText>
            </View>
          </Pressable>
        ))}
      </View>
    </View>
  );
}
