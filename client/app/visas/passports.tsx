// Passports and residence permits. All optional: used only to work out
// visa needs and which days count.

import { useState } from 'react';
import { Alert, Pressable, ScrollView, TextInput, View } from 'react-native';
import { format } from 'date-fns';
import { X } from 'lucide-react-native';
import DateTimePickerModal from 'react-native-modal-datetime-picker';

import { AppText } from '@/components/ui/AppText';
import { SunsetFill } from '@/components/ui/SunsetFill';
import { CountryPicker } from '@/components/travel/CountryPicker';
import { CountryBadge } from '@/components/travel/TravelBits';
import { VisaHeader } from '@/components/travel/VisaHeader';
import {
  useAddPassport, useAddResidence, useDeletePassport, useDeleteResidence, usePassports, useResidences,
} from '@/hooks/travel/useTravel';
import { visaStyles as styles } from '@/styles/travel/visaStyles';
import { colors } from '@/theme/colors';
import { countryName } from '@/utils/travel/countries';
import { SCHENGEN } from '@/utils/travel/days';
import { localDay } from '@/utils/dates';

const iso = (d: Date) => format(d, 'yyyy-MM-dd');

function RemoveButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} hitSlop={10} onPress={onPress}>
      <X size={18} color={colors.textSubtle} />
    </Pressable>
  );
}

export default function PassportsScreen() {
  const { data: passports = [] } = usePassports();
  const { data: residences = [] } = useResidences();
  const addPassport = useAddPassport();
  const delPassport = useDeletePassport();
  const addResidence = useAddResidence();
  const delResidence = useDeleteResidence();

  const [picking, setPicking] = useState<'passport' | 'residence' | null>(null);
  const [permit, setPermit] = useState<{ country: string; label: string; ends: Date | null } | null>(null);
  const [datePicker, setDatePicker] = useState(false);

  function pick(code: string) {
    const which = picking;
    setPicking(null);
    if (which === 'passport') {
      addPassport.mutate(
        { country: code },
        { onError: () => Alert.alert('Already added', `You already have a ${countryName(code)} passport here.`) },
      );
    } else {
      setPermit({ country: code, label: '', ends: null });
    }
  }

  function savePermit() {
    if (!permit) return;
    addResidence.mutate(
      { country: permit.country, label: permit.label.trim(), ends: permit.ends ? iso(permit.ends) : null },
      { onSuccess: () => setPermit(null) },
    );
  }

  function confirmRemove(what: string, run: () => void) {
    Alert.alert(`Remove ${what}?`, undefined, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: run },
    ]);
  }

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <VisaHeader title="Your passports" />
        <AppText style={styles.intro}>
          Optional. Used only to check visas and day limits for your trips. Never shown to your circles.
        </AppText>

        <View style={styles.card}>
          {passports.map((p, i) => (
            <View key={p.id} style={[styles.row, i === passports.length - 1 && styles.rowLast]}>
              <CountryBadge code={p.country} />
              <View style={styles.rowText}>
                <AppText style={styles.title}>{countryName(p.country)}</AppText>
                <AppText style={styles.meta}>
                  Passport{p.expires ? ` · expires ${format(localDay(p.expires), 'MMM yyyy')}` : ''}
                </AppText>
              </View>
              <RemoveButton
                label={`Remove ${countryName(p.country)} passport`}
                onPress={() => confirmRemove(`your ${countryName(p.country)} passport`, () => delPassport.mutate(p))}
              />
            </View>
          ))}
          <Pressable accessibilityRole="button" onPress={() => setPicking('passport')}>
            <AppText style={[styles.link, passports.length > 0 && { paddingTop: 12 }]}>
              {passports.length ? '+ Add another passport' : '+ Add your passport'}
            </AppText>
          </Pressable>
        </View>

        <View style={styles.card}>
          <AppText style={styles.label}>RESIDENCE AND VISAS YOU HOLD</AppText>
          {residences.map((r, i) => (
            <View key={r.id} style={[styles.row, i === residences.length - 1 && !permit && styles.rowLast]}>
              <CountryBadge code={r.country} />
              <View style={styles.rowText}>
                <AppText style={styles.title}>
                  {countryName(r.country)}
                  {r.label ? ` · ${r.label}` : ''}
                </AppText>
                <AppText style={styles.meta}>
                  Days there don’t count against limits
                  {r.ends ? ` · until ${format(localDay(r.ends), 'MMM d, yyyy')}` : ''}
                </AppText>
              </View>
              <RemoveButton
                label={`Remove ${countryName(r.country)} permit`}
                onPress={() => confirmRemove(`your ${countryName(r.country)} permit`, () => delResidence.mutate(r))}
              />
            </View>
          ))}

          {permit ? (
            <View style={{ marginTop: 12 }}>
              <View style={[styles.row, styles.rowLast, { paddingTop: 0 }]}>
                <CountryBadge code={permit.country} />
                <AppText style={styles.title}>{countryName(permit.country)}</AppText>
              </View>
              <TextInput
                value={permit.label}
                onChangeText={(label) => setPermit({ ...permit, label })}
                placeholder="What is it? e.g. Stamp 1G, D7 visa"
                placeholderTextColor={colors.textSubtle}
                style={styles.input}
              />
              <Pressable accessibilityRole="button" style={styles.field} onPress={() => setDatePicker(true)}>
                <AppText style={[styles.fieldText, !permit.ends && styles.fieldPlaceholder]}>
                  {permit.ends ? `Valid until ${format(permit.ends, 'MMM d, yyyy')}` : 'Valid until (optional)'}
                </AppText>
              </Pressable>
              {SCHENGEN.has(permit.country) ? (
                <AppText style={styles.note}>
                  Days in {countryName(permit.country)} won’t count. Days in other Schengen countries still do.
                </AppText>
              ) : null}
              <View style={styles.inputRow}>
                <Pressable accessibilityRole="button" style={[styles.ghostButton, { flex: 1 }]} onPress={() => setPermit(null)}>
                  <AppText style={styles.ghostText}>Cancel</AppText>
                </Pressable>
                <Pressable accessibilityRole="button" style={[styles.button, { flex: 1, marginTop: 10 }]} onPress={savePermit}>
                  <SunsetFill />
                  <AppText style={styles.buttonText}>Save</AppText>
                </Pressable>
              </View>
            </View>
          ) : (
            <Pressable accessibilityRole="button" onPress={() => setPicking('residence')}>
              <AppText style={[styles.link, residences.length > 0 && { paddingTop: 12 }]}>
                + Add a permit or long-stay visa
              </AppText>
            </Pressable>
          )}
        </View>

        <AppText style={styles.note}>
          Have two passports? The app picks the easier one for each country.
        </AppText>
      </ScrollView>

      <CountryPicker
        visible={picking !== null}
        title={picking === 'passport' ? 'Which passport?' : 'Where do you hold it?'}
        onPick={pick}
        onClose={() => setPicking(null)}
      />
      <DateTimePickerModal
        isVisible={datePicker}
        mode="date"
        themeVariant="dark"
        onConfirm={(d) => {
          setDatePicker(false);
          if (permit) setPermit({ ...permit, ends: d });
        }}
        onCancel={() => setDatePicker(false)}
      />
    </View>
  );
}
