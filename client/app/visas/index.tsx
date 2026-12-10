// Visas & days: Schengen 90/180 count, when days come back, the date to
// leave by, and where you are today.

import { useCallback, useEffect, useState } from 'react';
import { Linking, Pressable, ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { format, parseISO } from 'date-fns';
import { Calculator, CalendarDays, ChevronRight, IdCard, MapPin, TriangleAlert } from 'lucide-react-native';
import { useQueryClient } from '@tanstack/react-query';

import { AppText } from '@/components/ui/AppText';
import { SunsetFill } from '@/components/ui/SunsetFill';
import { Bar, DaysRing } from '@/components/travel/TravelBits';
import { VisaHeader } from '@/components/travel/VisaHeader';
import { VisaAlerts } from '@/components/travel/VisaAlerts';
import { useVisaSummary } from '@/hooks/travel/useVisaSummary';
import { useUpdateStay, useVisaRules } from '@/hooks/travel/useTravel';
import { visaStyles as styles } from '@/styles/travel/visaStyles';
import { colors } from '@/theme/colors';
import { countryName } from '@/utils/travel/countries';
import { startTracking, trackingState, type TrackingState } from '@/utils/travel/countryCheck';
import { LIMIT, possibleLayovers } from '@/utils/travel/days';

const nice = (iso: string) => format(parseISO(iso), 'MMM d');

function NavRow({
  icon, color, title, meta, onPress, last,
}: {
  icon: React.ReactNode; color: string; title: string; meta: string; onPress: () => void; last?: boolean;
}) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={[styles.navRow, last && styles.rowLast]}>
      <View style={[styles.navIcon, { backgroundColor: color }]}>{icon}</View>
      <View style={styles.rowText}>
        <AppText style={styles.title}>{title}</AppText>
        <AppText style={styles.meta}>{meta}</AppText>
      </View>
      <ChevronRight size={20} color={colors.textSubtle} />
    </Pressable>
  );
}

export default function VisasScreen() {
  const v = useVisaSummary();
  const s = v.summary;
  const qc = useQueryClient();
  const [tracking, setTracking] = useState<TrackingState | null>(null);
  const others = v.otherHere.map((o) => o.country);
  const { data: otherRules } = useVisaRules(others, v.passports.length > 0);

  const refreshTracking = useCallback(() => {
    trackingState().then(setTracking).catch(() => setTracking('off'));
  }, []);
  useEffect(refreshTracking, [refreshTracking]);

  async function turnOn() {
    const state = await startTracking().catch(() => 'off' as TrackingState);
    setTracking(state);
    qc.invalidateQueries({ queryKey: ['travel', 'stays'] });
  }

  const updateStay = useUpdateStay();
  const layover = possibleLayovers(v.stays, v.today)[0];

  const tone = s.left <= 0 ? colors.danger : s.left <= 14 ? colors.warning : colors.primary;

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <VisaHeader title="Visas & days" />

        <VisaAlerts />

        {v.freeMovement ? (
          <View style={styles.card}>
            <AppText style={styles.label}>SCHENGEN</AppText>
            <AppText style={styles.big}>No day limit</AppText>
            <AppText style={styles.body}>
              Your {countryName(v.freeMovementPassport)} passport lets you stay in the Schengen area as long as you like.
            </AppText>
          </View>
        ) : (
          <View style={styles.card}>
            <View style={styles.ringWrap}>
              <DaysRing used={s.used} size={180} />
              <AppText style={[styles.big, { marginTop: 10 }]}>
                {s.over ? `${s.used - LIMIT} days over` : `${s.left} days left`}
              </AppText>
              <AppText style={styles.meta}>Schengen · any 180 days</AppText>
              {v.schengenHereName ? (
                <AppText style={[styles.body, { marginTop: 6 }]}>
                  You’re in {v.schengenHereName} · day {s.stayDay} of this visit
                </AppText>
              ) : null}
            </View>

            {s.back.length ? (
              <View style={styles.soft}>
                <AppText style={styles.label}>DAYS COME BACK</AppText>
                <AppText style={styles.body}>
                  {s.back
                    .slice(0, 3)
                    .map((b) => `+${b.count} from ${nice(b.from)}`)
                    .join(' · ')}
                </AppText>
              </View>
            ) : null}

            {s.leaveBy ? (
              <AppText style={[styles.body, { marginTop: 10 }]}>
                Latest you can stay this time: <AppText style={styles.bold}>{nice(s.leaveBy)}</AppText>
              </AppText>
            ) : null}

            {s.over ? (
              <View style={styles.warn}>
                <TriangleAlert size={18} color={colors.danger} />
                <AppText style={styles.warnText}>
                  You’re over the 90-day limit. Check your stays are right, and leave the area as soon as you can.
                </AppText>
              </View>
            ) : s.inZoneToday && s.left <= 14 ? (
              <View style={[styles.warn, styles.caution]}>
                <TriangleAlert size={18} color={tone} />
                <AppText style={styles.warnText}>
                  Only {s.left} days left. Leave by {s.leaveBy ? nice(s.leaveBy) : 'soon'} to stay under 90.
                </AppText>
              </View>
            ) : null}
          </View>
        )}

        {layover ? (
          <View style={styles.card}>
            <AppText style={styles.label}>QUICK CHECK</AppText>
            <AppText style={styles.title}>
              Just changing planes in {countryName(layover.country)} on {nice(layover.entered)}?
            </AppText>
            <AppText style={[styles.body, { marginTop: 4 }]}>
              If you stayed airside and didn’t go through passport control, that day doesn’t count.
            </AppText>
            <View style={styles.inputRow}>
              <Pressable
                accessibilityRole="button"
                style={[styles.ghostButton, { flex: 1 }]}
                onPress={() => updateStay.mutate({ id: layover.id, transit: false })}
              >
                <AppText style={styles.ghostText}>No, I went in</AppText>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                style={[styles.button, { flex: 1, marginTop: 10 }]}
                onPress={() => updateStay.mutate({ id: layover.id, transit: true })}
              >
                <SunsetFill />
                <AppText style={styles.buttonText}>Yes, airside</AppText>
              </Pressable>
            </View>
          </View>
        ) : null}

        {v.otherHere.map(({ country, visit }) => {
          const rule = otherRules?.rules.find((r) => r.country === country);
          const limit = rule?.days ?? null;
          return (
            <View key={country} style={styles.card}>
              <View style={styles.between}>
                <AppText style={styles.title}>{countryName(country)}</AppText>
                <AppText style={styles.meta}>
                  day {visit?.day ?? 1}
                  {limit ? ` of ${limit}` : ''}
                </AppText>
              </View>
              {limit ? <Bar used={visit?.day ?? 1} limit={limit} color={colors.success} /> : null}
              <AppText style={styles.meta}>
                {limit ? `Up to ${limit} days per visit on your passport` : 'Add your passport to see the limit'}
              </AppText>
            </View>
          );
        })}

        <View style={styles.card}>
          <AppText style={styles.label}>TODAY</AppText>
          <View style={[styles.row, styles.rowLast, { paddingVertical: 4 }]}>
            <View style={[styles.navIcon, { backgroundColor: tracking === 'background' ? colors.success : colors.surfaceMuted }]}>
              <MapPin size={20} color={colors.text} />
            </View>
            <View style={styles.rowText}>
              <AppText style={styles.title}>
                {v.schengenHereName ?? (v.otherHere[0] ? countryName(v.otherHere[0].country) : 'Not abroad today')}
              </AppText>
              <AppText style={styles.meta}>
                {tracking === 'background'
                  ? 'Counted automatically whenever you move'
                  : tracking === 'foreground'
                    ? 'Counted when you open the app'
                    : 'Not counting automatically'}
              </AppText>
            </View>
          </View>
          {tracking === 'off' ? (
            <Pressable accessibilityRole="button" style={styles.button} onPress={turnOn}>
              <SunsetFill />
              <AppText style={styles.buttonText}>Count my days automatically</AppText>
            </Pressable>
          ) : tracking === 'foreground' ? (
            <Pressable accessibilityRole="button" onPress={() => Linking.openSettings()}>
              <AppText style={styles.note}>
                To count days when the app is closed, set Location to “Always” in Settings.
              </AppText>
              <AppText style={styles.link}>Open Settings</AppText>
            </Pressable>
          ) : null}
          <AppText style={styles.note}>
            Checks your country when you move a real distance, using low-power location. Only the
            country and date are saved.
          </AppText>
        </View>

        <View style={[styles.card, { paddingVertical: 4 }]}>
          <NavRow
            icon={<IdCard size={20} color={colors.text} />}
            color={colors.sunset[0]}
            title="Passports and permits"
            meta={
              v.passports.length
                ? v.passports.map((p) => countryName(p.country)).join(', ')
                : 'Optional. Add yours to see visa needs'
            }
            onPress={() => router.push('/visas/passports')}
          />
          <NavRow
            icon={<CalendarDays size={20} color={colors.text} />}
            color={colors.sunset[1]}
            title="Stays"
            meta={v.stays.length ? `${v.stays.length} stays · add or fix one` : 'Add past stays from your trips'}
            onPress={() => router.push('/visas/stays')}
          />
          <NavRow
            icon={<Calculator size={20} color={colors.text} />}
            color={colors.sunset[3]}
            title="What-if calculator"
            meta="Try any dates without making a trip"
            onPress={() => router.push('/visas/calculator')}
            last
          />
        </View>

        <AppText style={styles.note}>
          Visa rules come from the open Passport Index data (February 2026) and official sites. Rules
          change, so always confirm on the official site before you travel.
        </AppText>
      </ScrollView>
    </View>
  );
}
