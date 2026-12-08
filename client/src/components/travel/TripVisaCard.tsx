// Visas & days inside a trip: what this trip does to your Schengen count,
// the date to leave by, and what each country needs from your passport.

import { Linking, Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { format, parseISO } from 'date-fns';
import { TriangleAlert } from 'lucide-react-native';

import { AppText } from '@/components/ui/AppText';
import { useCountriesAt } from '@/hooks/travel/useCountriesAt';
import { usePassports, useResidences, useStays, useVisaRules } from '@/hooks/travel/useTravel';
import { visaStyles as styles } from '@/styles/travel/visaStyles';
import { colors } from '@/theme/colors';
import { countryName } from '@/utils/travel/countries';
import { forecast, hasFreeMovement, LIMIT, SCHENGEN } from '@/utils/travel/days';

import { Bar, CountryBadge, Pill, STATUS_TEXT } from './TravelBits';

type Point = { latitude: number; longitude: number };

const nice = (iso: string) => format(parseISO(iso), 'MMM d');

export function TripVisaCard({
  points, start, end, style,
}: {
  points: Point[];
  start: string;
  end?: string | null;
  style?: object;
}) {
  const { data: countries = [] } = useCountriesAt(points);
  const { data: passports = [] } = usePassports();
  const { data: stays = [] } = useStays();
  const { data: residences = [] } = useResidences();
  const codes = passports.map((p) => p.country);
  const { data: rules } = useVisaRules(countries, codes.length > 0);

  if (!countries.length) return null;
  const abroad = countries.filter((c) => !codes.includes(c));
  if (codes.length && !abroad.length) return null;

  const schengen = countries.some((c) => SCHENGEN.has(c)) && !hasFreeMovement(codes);
  const f = schengen ? forecast(stays, start, end || start, residences) : null;
  const tone = !f ? colors.primary : f.overOn ? colors.danger : LIMIT - f.peakUsed <= 14 ? colors.warning : colors.success;

  return (
    <View style={[styles.card, style]}>
      {f ? (
        <>
          <AppText style={styles.label}>SCHENGEN DAYS</AppText>
          <View style={styles.between}>
            <AppText style={styles.title}>This trip uses {f.tripDays}</AppText>
            <AppText style={styles.meta}>
              Peaks at {Math.min(f.peakUsed, 999)} of {LIMIT}
            </AppText>
          </View>
          <Bar used={f.peakUsed} limit={LIMIT} color={tone} />
          <AppText style={styles.meta}>
            {f.overOn
              ? `You’d go over on ${nice(f.overOn)}.`
              : `You’ll have ${f.leftAfter} days left when it ends.`}
          </AppText>
          {f.overOn && f.leaveBy ? (
            <View style={styles.warn}>
              <TriangleAlert size={18} color={colors.danger} />
              <AppText style={styles.warnText}>
                Leave the Schengen area by <AppText style={styles.bold}>{nice(f.leaveBy)}</AppText>, or
                shorten the trip by {f.peakUsed - LIMIT} {f.peakUsed - LIMIT === 1 ? 'day' : 'days'}.
              </AppText>
            </View>
          ) : null}
        </>
      ) : null}

      {codes.length === 0 ? (
        <Pressable accessibilityRole="link" onPress={() => router.push('/visas/passports')}>
          <AppText style={[styles.body, f && { marginTop: 12 }]}>
            Add your passport to see what {countries.map(countryName).join(' and ')} needs from you.
          </AppText>
          <AppText style={styles.link}>Add passport</AppText>
        </Pressable>
      ) : (
        <View style={f ? { marginTop: 8 } : undefined}>
          {!f ? <AppText style={styles.label}>VISAS</AppText> : null}
          {(rules?.rules ?? []).filter((r) => r.status !== 'home').map((r, i, all) => {
            const st = STATUS_TEXT[r.status];
            return (
              <View key={r.country} style={[styles.row, i === all.length - 1 && styles.rowLast]}>
                <CountryBadge code={r.country} />
                <View style={styles.rowText}>
                  <AppText style={styles.title}>{countryName(r.country)}</AppText>
                  <AppText style={styles.meta}>
                    {st.long(r.days)}
                    {codes.length > 1 && r.passport ? ` · ${countryName(r.passport)} passport` : ''}
                  </AppText>
                  {r.apply_url ? (
                    <Pressable accessibilityRole="link" onPress={() => Linking.openURL(r.apply_url!)}>
                      <AppText style={[styles.link, { paddingBottom: 0 }]}>Apply for the {r.apply_name} →</AppText>
                    </Pressable>
                  ) : r.status === 'visa_required' && r.advice_url ? (
                    <Pressable accessibilityRole="link" onPress={() => Linking.openURL(r.advice_url!)}>
                      <AppText style={[styles.link, { paddingBottom: 0 }]}>How to apply →</AppText>
                    </Pressable>
                  ) : null}
                </View>
                <Pill text={st.short} color={st.color} />
              </View>
            );
          })}
          {rules?.rules.some((r) => r.note) ? (
            <AppText style={styles.note}>{rules.rules.find((r) => r.note)!.note}</AppText>
          ) : null}
        </View>
      )}
    </View>
  );
}
