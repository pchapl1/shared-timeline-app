// What-if calculator: try any Schengen dates against your real stays,
// without making a trip.

import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { addDays, format } from 'date-fns';
import { CalendarDays, TriangleAlert } from 'lucide-react-native';
import DateTimePickerModal from 'react-native-modal-datetime-picker';

import { AppText } from '@/components/ui/AppText';
import { Bar, DaysRing } from '@/components/travel/TravelBits';
import { VisaHeader } from '@/components/travel/VisaHeader';
import { useVisaSummary } from '@/hooks/travel/useVisaSummary';
import { visaStyles as styles } from '@/styles/travel/visaStyles';
import { colors } from '@/theme/colors';
import { forecast, lastDayYouCanStay, LIMIT, toDay, fromDay, zoneDays } from '@/utils/travel/days';

const iso = (d: Date) => format(d, 'yyyy-MM-dd');
const nice = (s: string) => format(new Date(`${s}T12:00:00`), 'MMM d');

export default function CalculatorScreen() {
  const v = useVisaSummary();
  const [from, setFrom] = useState<Date>(addDays(new Date(), 30));
  const [to, setTo] = useState<Date>(addDays(new Date(), 44));
  const [picker, setPicker] = useState<'from' | 'to' | null>(null);

  const f = forecast(v.stays, iso(from), iso(to), v.residences);
  const days = zoneDays(v.stays, undefined, v.residences);
  const longest = lastDayYouCanStay(days, toDay(iso(from)));
  const maxDays = longest === null ? 0 : longest - toDay(iso(from)) + 1;
  const tone = f.overOn ? colors.danger : LIMIT - f.peakUsed <= 14 ? colors.warning : colors.success;

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content}>
        <VisaHeader title="What if…" />
        <AppText style={styles.intro}>
          Try any dates in the Schengen area. It uses your real stays, but doesn’t save anything.
        </AppText>

        <View style={styles.inputRow}>
          <Pressable accessibilityRole="button" style={styles.field} onPress={() => setPicker('from')}>
            <CalendarDays size={18} color={colors.textSubtle} />
            <AppText style={styles.fieldText}>From {format(from, 'MMM d')}</AppText>
          </Pressable>
          <Pressable accessibilityRole="button" style={styles.field} onPress={() => setPicker('to')}>
            <CalendarDays size={18} color={colors.textSubtle} />
            <AppText style={styles.fieldText}>To {format(to, 'MMM d')}</AppText>
          </Pressable>
        </View>

        {v.freeMovement ? (
          <View style={styles.card}>
            <AppText style={styles.body}>Your passport has no Schengen day limit, so any dates work.</AppText>
          </View>
        ) : (
          <View style={styles.card}>
            <View style={[styles.between, { alignItems: 'center' }]}>
              <View style={{ flex: 1, paddingRight: 12 }}>
                <AppText style={styles.label}>AT MOST</AppText>
                <AppText style={styles.big}>
                  {f.peakUsed} of {LIMIT}
                </AppText>
                <AppText style={styles.meta}>
                  {f.tripDays} days in the area ·{' '}
                  {f.overOn ? `over on ${nice(f.overOn)}` : `${f.leftAfter} left at the end`}
                </AppText>
              </View>
              <DaysRing used={Math.min(f.peakUsed, 999)} size={96} caption="of 90" />
            </View>
            <Bar used={f.peakUsed} limit={LIMIT} color={tone} />
            {f.overOn && f.leaveBy ? (
              <View style={styles.warn}>
                <TriangleAlert size={18} color={colors.danger} />
                <AppText style={styles.warnText}>
                  Too long by {f.peakUsed - LIMIT}. Leave by <AppText style={styles.bold}>{nice(f.leaveBy)}</AppText>.
                </AppText>
              </View>
            ) : null}
            <View style={styles.soft}>
              <AppText style={styles.body}>
                Arriving {format(from, 'MMM d')}, the longest you can stay is{' '}
                <AppText style={styles.bold}>
                  {maxDays} {maxDays === 1 ? 'day' : 'days'}
                </AppText>
                {longest !== null && maxDays > 0 ? ` (until ${nice(fromDay(longest))})` : ''}.
              </AppText>
            </View>
          </View>
        )}
      </ScrollView>

      <DateTimePickerModal
        isVisible={picker !== null}
        mode="date"
        themeVariant="dark"
        date={picker === 'to' ? to : from}
        onConfirm={(d) => {
          if (picker === 'from') {
            setFrom(d);
            if (to < d) setTo(d);
          } else setTo(d < from ? from : d);
          setPicker(null);
        }}
        onCancel={() => setPicker(null)}
      />
    </View>
  );
}
