// Stays abroad: found in your trips and memories, typed in by hand, or
// counted from location. Each day of a stay counts, both ends included.

import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Modal, Pressable, ScrollView, View } from 'react-native';
import { format, parseISO } from 'date-fns';
import { CalendarDays, Globe } from 'lucide-react-native';
import DateTimePickerModal from 'react-native-modal-datetime-picker';

import { AppText } from '@/components/ui/AppText';
import { SunsetFill } from '@/components/ui/SunsetFill';
import { CountryPicker } from '@/components/travel/CountryPicker';
import { CountryBadge, Tick } from '@/components/travel/TravelBits';
import { VisaHeader } from '@/components/travel/VisaHeader';
import { useStaySuggestions } from '@/hooks/travel/useStaySuggestions';
import { useAddStay, useDeleteStay, usePassports, useStays, useUpdateStay } from '@/hooks/travel/useTravel';
import { addStay } from '@/services/travel';
import { useQueryClient } from '@tanstack/react-query';
import { visaStyles as styles } from '@/styles/travel/visaStyles';
import { colors } from '@/theme/colors';
import type { Stay } from '@/types/travel';
import { countryName } from '@/utils/travel/countries';
import { toDay } from '@/utils/travel/days';

const SOURCE = { manual: 'typed in', trip: 'from a trip', memory: 'from memories', location: 'from location' };

function range(a: string, b: string) {
  const A = parseISO(a);
  const B = parseISO(b);
  if (a === b) return format(A, 'MMM d, yyyy');
  if (A.getFullYear() !== B.getFullYear()) return `${format(A, 'MMM d, yyyy')} to ${format(B, 'MMM d, yyyy')}`;
  if (A.getMonth() === B.getMonth()) return `${format(A, 'MMM d')} to ${format(B, 'd, yyyy')}`;
  return `${format(A, 'MMM d')} to ${format(B, 'MMM d, yyyy')}`;
}

type Draft = { id?: number; country: string | null; entered: Date | null; left: Date | null; transit: boolean };

export default function StaysScreen() {
  const qc = useQueryClient();
  const { data: stays } = useStays();
  const { data: passports = [] } = usePassports();
  const home = passports.map((p) => p.country);
  const { data: suggestions, isLoading: finding } = useStaySuggestions(stays, home);
  const add = useAddStay();
  const update = useUpdateStay();
  const del = useDeleteStay();

  const [skipped, setSkipped] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [picker, setPicker] = useState<'country' | 'entered' | 'left' | null>(null);

  useEffect(() => setSkipped([]), [suggestions?.length]);

  const chosen = (suggestions ?? []).filter((s) => !skipped.includes(s.key));

  async function addChosen() {
    setSaving(true);
    try {
      for (const s of chosen) {
        await addStay({ country: s.country, entered: s.entered, left: s.left, source: s.source, note: s.label });
      }
      qc.invalidateQueries({ queryKey: ['travel'] });
    } catch {
      Alert.alert('Something went wrong', 'Some stays were not saved. Try again.');
    } finally {
      setSaving(false);
    }
  }

  function openStay(s?: Stay) {
    setDraft(
      s
        ? { id: s.id, country: s.country, entered: parseISO(s.entered), left: parseISO(s.left), transit: s.transit === true }
        : { country: null, entered: null, left: null, transit: false },
    );
  }

  const oneDay =
    !!draft?.entered && (!draft.left || format(draft.left, 'yyyy-MM-dd') === format(draft.entered, 'yyyy-MM-dd'));

  function saveDraft() {
    if (!draft?.country || !draft.entered) return;
    const body = {
      country: draft.country,
      entered: format(draft.entered, 'yyyy-MM-dd'),
      left: format(draft.left ?? draft.entered, 'yyyy-MM-dd'),
      transit: oneDay ? draft.transit : null,
    };
    if (toDay(body.left) < toDay(body.entered)) {
      Alert.alert('Check the dates', 'The day you left can’t be before the day you arrived.');
      return;
    }
    const done = { onSuccess: () => setDraft(null) };
    if (draft.id) update.mutate({ id: draft.id, ...body }, done);
    else add.mutate({ ...body, source: 'manual' }, done);
  }

  function removeDraft() {
    const s = stays?.find((x) => x.id === draft?.id);
    if (!s) return;
    Alert.alert('Delete this stay?', `${countryName(s.country)}, ${range(s.entered, s.left)}`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => del.mutate(s, { onSuccess: () => setDraft(null) }) },
    ]);
  }

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content}>
        <VisaHeader title="Stays" />

        {finding ? (
          <View style={[styles.card, { flexDirection: 'row', gap: 10, alignItems: 'center' }]}>
            <ActivityIndicator color={colors.primary} />
            <AppText style={styles.body}>Looking through your trips and memories…</AppText>
          </View>
        ) : suggestions && suggestions.length > 0 ? (
          <>
            <AppText style={styles.intro}>
              Found in your trips and memories. Tick the ones that are right.
            </AppText>
            <View style={styles.card}>
              {suggestions.map((s, i) => {
                const on = !skipped.includes(s.key);
                return (
                  <View key={s.key} style={[styles.row, i === suggestions.length - 1 && styles.rowLast]}>
                    <CountryBadge code={s.country} />
                    <View style={styles.rowText}>
                      <AppText style={styles.title}>{countryName(s.country)}</AppText>
                      <AppText style={styles.meta}>
                        {range(s.entered, s.left)} · {s.label}
                      </AppText>
                    </View>
                    <Tick
                      on={on}
                      onPress={() => setSkipped(on ? [...skipped, s.key] : skipped.filter((k) => k !== s.key))}
                    />
                  </View>
                );
              })}
              <Pressable
                accessibilityRole="button"
                disabled={!chosen.length || saving}
                style={[styles.button, !chosen.length && { opacity: 0.4 }]}
                onPress={addChosen}
              >
                <SunsetFill />
                <AppText style={styles.buttonText}>
                  {saving ? 'Adding…' : `Add ${chosen.length} ${chosen.length === 1 ? 'stay' : 'stays'}`}
                </AppText>
              </Pressable>
            </View>
          </>
        ) : null}

        <View style={styles.card}>
          <AppText style={styles.label}>YOUR STAYS</AppText>
          {(stays ?? []).length === 0 ? (
            <AppText style={styles.body}>No stays yet. Add the last 180 days to get your count right.</AppText>
          ) : null}
          {(stays ?? []).map((s, i, all) => (
            <Pressable
              key={s.id}
              accessibilityRole="button"
              onPress={() => openStay(s)}
              style={[styles.row, i === all.length - 1 && styles.rowLast]}
            >
              <CountryBadge code={s.country} />
              <View style={styles.rowText}>
                <AppText style={styles.title}>{countryName(s.country)}</AppText>
                <AppText style={styles.meta}>
                  {range(s.entered, s.left)} · {s.transit ? 'changing planes, not counted' : SOURCE[s.source]}
                </AppText>
              </View>
              <AppText style={[styles.title, s.transit && { color: colors.textSubtle }]}>
                {s.transit ? 0 : s.days}
              </AppText>
            </Pressable>
          ))}
          <Pressable accessibilityRole="button" onPress={() => openStay()}>
            <AppText style={[styles.link, { paddingTop: 12 }]}>+ Add a stay by hand</AppText>
          </Pressable>
        </View>
        <AppText style={styles.note}>
          A day counts if you were there for any part of it, so travel days count in both countries.
        </AppText>
      </ScrollView>

      <Modal visible={!!draft} transparent animationType="slide" onRequestClose={() => setDraft(null)}>
        <Pressable style={styles.sheetBackdrop} onPress={() => setDraft(null)}>
          <Pressable style={styles.sheet} onPress={() => {}}>
            <View style={styles.grabber} />
            <AppText style={styles.sheetTitle}>{draft?.id ? 'Edit stay' : 'Add a stay'}</AppText>
            <Pressable accessibilityRole="button" style={styles.field} onPress={() => setPicker('country')}>
              <Globe size={18} color={colors.textSubtle} />
              <AppText style={[styles.fieldText, !draft?.country && styles.fieldPlaceholder]}>
                {draft?.country ? countryName(draft.country) : 'Country'}
              </AppText>
            </Pressable>
            <View style={styles.inputRow}>
              <Pressable accessibilityRole="button" style={styles.field} onPress={() => setPicker('entered')}>
                <CalendarDays size={18} color={colors.textSubtle} />
                <AppText style={[styles.fieldText, !draft?.entered && styles.fieldPlaceholder]}>
                  {draft?.entered ? `In · ${format(draft.entered, 'MMM d')}` : 'Arrived'}
                </AppText>
              </Pressable>
              <Pressable accessibilityRole="button" style={styles.field} onPress={() => setPicker('left')}>
                <CalendarDays size={18} color={colors.textSubtle} />
                <AppText style={[styles.fieldText, !draft?.left && styles.fieldPlaceholder]}>
                  {draft?.left ? `Out · ${format(draft.left, 'MMM d')}` : 'Left'}
                </AppText>
              </Pressable>
            </View>
            {oneDay ? (
              <Pressable
                accessibilityRole="checkbox"
                accessibilityState={{ checked: !!draft?.transit }}
                style={[styles.row, styles.rowLast]}
                onPress={() => draft && setDraft({ ...draft, transit: !draft.transit })}
              >
                <View style={styles.rowText}>
                  <AppText style={styles.title}>Just changing planes</AppText>
                  <AppText style={styles.meta}>Stayed airside, no passport control. Doesn’t count.</AppText>
                </View>
                <Tick on={!!draft?.transit} onPress={() => draft && setDraft({ ...draft, transit: !draft.transit })} />
              </Pressable>
            ) : null}
            <Pressable
              accessibilityRole="button"
              style={[styles.button, !(draft?.country && draft?.entered) && { opacity: 0.4 }]}
              onPress={saveDraft}
            >
              <SunsetFill />
              <AppText style={styles.buttonText}>Save stay</AppText>
            </Pressable>
            {draft?.id ? (
              <Pressable accessibilityRole="button" style={styles.ghostButton} onPress={removeDraft}>
                <AppText style={[styles.ghostText, { color: colors.danger }]}>Delete stay</AppText>
              </Pressable>
            ) : null}
          </Pressable>
        </Pressable>
        {/* Nested so they can open on top of this sheet. */}
          <CountryPicker
            visible={picker === 'country'}
            onPick={(code) => {
              setPicker(null);
              if (draft) setDraft({ ...draft, country: code });
            }}
            onClose={() => setPicker(null)}
          />
          <DateTimePickerModal
            isVisible={picker === 'entered' || picker === 'left'}
            mode="date"
            themeVariant="dark"
            date={(picker === 'left' ? draft?.left ?? draft?.entered : draft?.entered) ?? new Date()}
            onConfirm={(d) => {
              const which = picker;
              setPicker(null);
              if (!draft) return;
              if (which === 'entered') setDraft({ ...draft, entered: d, left: draft.left && draft.left < d ? d : draft.left });
              else setDraft({ ...draft, left: d });
            }}
            onCancel={() => setPicker(null)}
          />
      </Modal>

    </View>
  );
}
