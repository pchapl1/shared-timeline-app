// House-sits and the sit planner (Phillip, Dec 8: "We apply for a lot, so
// an algorithm that shows our open dates and which sits put together would
// work best"). The planner picks the mix of applied sits that fills the
// most nights without clashing with trips or confirmed sits; a handover day
// between two sits is fine.

import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { format, parseISO } from 'date-fns';
import { ChevronLeft, House, Plus, Sparkles } from 'lucide-react-native';

import { AppText } from '@/components/ui/AppText';
import { useSitPlan } from '@/hooks/trips/useSits';
import { useTrips } from '@/hooks/trips/useTrips';
import { colors } from '@/theme/colors';
import { fonts } from '@/theme/typography';
import { sitStyles as styles, sitStatusColors } from '@/styles/trips/sitStyles';
import { plansTabStyles as tabs } from '@/styles/circles/plansTabStyles';
import { tripPhase } from '@/utils/trips/tripDates';

import type { DateGap, PlannedSit, Trip } from '@/types/trip';
import { SkeletonList } from '@/components/ui/loading';

const range = (a: string, b: string) => {
  const s = parseISO(a);
  const e = parseISO(b);
  return s.getMonth() === e.getMonth() ? `${format(s, 'MMM d')} – ${format(e, 'd')}` : `${format(s, 'MMM d')} – ${format(e, 'MMM d')}`;
};

function SitLine({ sit, reason }: { sit: PlannedSit | Trip; reason?: string }) {
  const planned = 'nights' in sit;
  const start = sit.start_date;
  const end = (planned ? sit.end_date : sit.end_date ?? sit.start_date) as string;
  const pets = planned ? sit.pets : (sit.pets ?? []).map((p) => p.name);
  const st = sitStatusColors(planned ? sit.status : sit.sit_status);
  return (
    <Pressable accessibilityRole="button" style={styles.sitRow} onPress={() => router.push(`/circles/${sit.circle}/trips/${sit.id}`)}>
      <View style={styles.sitIcon}>
        <House size={18} color={colors.primary} />
      </View>
      <View style={{ flex: 1 }}>
        <AppText style={styles.sitTitle} numberOfLines={1}>{sit.title}</AppText>
        <AppText style={styles.sitMeta} numberOfLines={1}>
          {[range(start, end), pets.length ? pets.join(', ') : null, reason].filter(Boolean).join(' · ')}
        </AppText>
      </View>
      <View style={[styles.badge, { backgroundColor: st.bg }]}>
        <AppText style={[styles.badgeText, { color: st.fg }]}>{st.label}</AppText>
      </View>
    </Pressable>
  );
}

function Gaps({ gaps }: { gaps: DateGap[] }) {
  if (!gaps.length) return <AppText style={styles.hint}>No free stretches of 2+ nights in the next 6 months.</AppText>;
  return (
    <>
      {gaps.slice(0, 6).map((g) => (
        <View key={g.start_date} style={styles.gap}>
          <AppText style={styles.gapText}>{range(g.start_date, g.end_date)}</AppText>
          <AppText style={styles.gapNights}>{g.nights} nights free</AppText>
        </View>
      ))}
    </>
  );
}

type Tab = 'applied' | 'confirmed' | 'past';

export default function SitsScreen() {
  const { data: plan, isLoading } = useSitPlan();
  const { data: plans = [] } = useTrips();
  const [tab, setTab] = useState<Tab>('applied');

  const sits = plans.filter((p) => p.kind === 'housesit');
  const lists: Record<Tab, Trip[]> = {
    applied: sits.filter((s) => s.sit_status === 'applied' && tripPhase(s) !== 'past'),
    confirmed: sits.filter((s) => (s.sit_status || 'confirmed') === 'confirmed' && tripPhase(s) !== 'past'),
    past: sits.filter((s) => tripPhase(s) === 'past' || s.sit_status === 'declined'),
  };
  const shown = [...lists[tab]].sort((a, b) =>
    tab === 'past' ? b.start_date.localeCompare(a.start_date) : a.start_date.localeCompare(b.start_date)
  );
  const firstCircle = sits[0]?.circle;

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <ScrollView contentContainerStyle={{ paddingTop: 56, paddingBottom: 80 }}>
        <View style={{ paddingHorizontal: 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Pressable accessibilityRole="button" accessibilityLabel="Back" hitSlop={10} onPress={() => router.back()} style={{ flexDirection: 'row', alignItems: 'center' }}>
            <ChevronLeft size={22} color={colors.text} />
            <AppText style={{ fontSize: 15, color: colors.text }}>Plans</AppText>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push(firstCircle ? { pathname: '/circles/[id]/add-housesit', params: { id: String(firstCircle) } } : '/add-housesit')}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}
          >
            <Plus size={16} color={colors.primary} />
            <AppText style={styles.link}>Add a sit</AppText>
          </Pressable>
        </View>
        <AppText style={{ fontSize: 32, lineHeight: 40, fontFamily: fonts.bold, color: colors.text, marginHorizontal: 20, marginTop: 12 }}>
          House-sits
        </AppText>

        <View style={styles.card}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 6 }}>
            <Sparkles size={15} color={colors.primary} />
            <AppText style={[styles.cardTitle, { marginBottom: 0 }]}>Best mix of what you’ve applied for</AppText>
          </View>
          {isLoading || !plan ? (
            <SkeletonList variant="rows" />
          ) : plan.best.length === 0 ? (
            <AppText style={styles.hint}>
              Add the sits you apply for (status “Applied”) and this picks the combination that fills the most nights without clashing.
            </AppText>
          ) : (
            <>
              <AppText style={styles.planNights}>{plan.best_nights} nights</AppText>
              <AppText style={styles.hint}>
                {plan.best.length === 1 ? 'One sit fits best.' : `${plan.best.length} sits fit together without clashing.`}
              </AppText>
              <View style={{ marginTop: 8 }}>
                {plan.best.map((s) => <SitLine key={s.id} sit={s} />)}
              </View>
              {plan.left_out.length > 0 && (
                <>
                  <AppText style={[styles.cardTitle, { marginTop: 14, marginBottom: 0 }]}>Left out</AppText>
                  {plan.left_out.map((s) => <SitLine key={s.id} sit={s} reason={s.reason} />)}
                </>
              )}
            </>
          )}
        </View>

        <View style={styles.card}>
          <AppText style={styles.cardTitle}>Open dates</AppText>
          <AppText style={[styles.hint, { marginBottom: 6 }]}>
            {plan?.best.length ? 'Still free if you get the best mix above.' : 'Free between your trips and confirmed sits.'}
          </AppText>
          {plan && <Gaps gaps={plan.best.length ? plan.open_after_best : plan.open_dates} />}
        </View>

        <View style={{ paddingHorizontal: 20, marginTop: 22 }}>
          <View style={tabs.segments}>
            {(['applied', 'confirmed', 'past'] as Tab[]).map((key) => {
              const on = key === tab;
              return (
                <Pressable key={key} accessibilityRole="tab" accessibilityState={{ selected: on }} style={[tabs.segment, on && tabs.segmentActive]} onPress={() => setTab(key)}>
                  <AppText style={[tabs.segmentText, on && tabs.segmentTextActive]}>
                    {key === 'applied' ? 'Applied' : key === 'confirmed' ? 'Confirmed' : 'Past'} {lists[key].length ? `(${lists[key].length})` : ''}
                  </AppText>
                </Pressable>
              );
            })}
          </View>
          {shown.length === 0 ? (
            <AppText style={styles.hint}>
              {tab === 'applied' ? 'No open applications.' : tab === 'confirmed' ? 'No confirmed sits coming up.' : 'No past sits yet.'}
            </AppText>
          ) : (
            shown.map((s) => <SitLine key={s.id} sit={s} />)
          )}
        </View>
      </ScrollView>
    </View>
  );
}
