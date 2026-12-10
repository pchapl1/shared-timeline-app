// Edit a memory, in the same style as Edit circle (Phillip, Dec 10: the old
// page sat under the status bar, its Back was hidden and the text was dark on
// dark). Cancel at the top, title, story, date, place, which plan it's from
// as pills, Save 

import { useEffect, useState } from 'react';
import { Alert, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { format } from 'date-fns';
import { ChevronLeft } from 'lucide-react-native';

import { AppButton } from '@/components/ui/AppButton';
import { AppText } from '@/components/ui/AppText';
import { LocationSearch } from '@/components/search/LocationSearch';
import { useMemory } from '@/hooks/useMemory';
import { useTrips } from '@/hooks/trips/useTrips';
import { useUpdateMemory } from '@/hooks/memories/useUpdateMemory';
import { colors } from '@/theme/colors';
import { themed } from '@/theme/scheme';
import { cardSurface } from '@/theme/surfaces';
import { radius } from '@/theme/radius';
import { spacing } from '@/theme/spacing';
import { fonts } from '@/theme/typography';
import { localDay } from '@/utils/dates';
import { LoadingScreen } from '@/components/ui/loading';

export default function EditMemoryScreen() {
  const { id, memoryId } = useLocalSearchParams<{ id: string; memoryId: string }>();
  const insets = useSafeAreaInsets();
  const circleId = Number(id);

  const { data: memory, isLoading } = useMemory(memoryId);
  const { data: trips = [] } = useTrips(circleId);
  const update = useUpdateMemory(circleId, Number(memoryId));

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [memoryDate, setMemoryDate] = useState(new Date());
  const [pickingDate, setPickingDate] = useState(false);
  const [locationName, setLocationName] = useState('');
  const [latitude, setLatitude] = useState('');
  const [longitude, setLongitude] = useState('');
  const [tripId, setTripId] = useState<number | null>(null);

  useEffect(() => {
    if (!memory) return;
    setTitle(memory.title);
    setDescription(memory.description ?? '');
    setMemoryDate(localDay(memory.memory_date));
    setLocationName(memory.location_name ?? '');
    setLatitude(memory.latitude ?? '');
    setLongitude(memory.longitude ?? '');
    setTripId(memory.trip ?? null);
  }, [memory]);

  const leave = () =>
    router.canGoBack() ? router.back() : router.replace(`/circles/${id}/memories/${memoryId}` as never);

  async function save() {
    const trimmed = title.trim();
    if (!trimmed) {
      Alert.alert('Add a title', 'A memory needs a title.');
      return;
    }
    try {
      await update.mutateAsync({
        trip: tripId,
        title: trimmed,
        description,
        memory_date: format(memoryDate, 'yyyy-MM-dd'),
        location_name: locationName,
        latitude: latitude || null,
        longitude: longitude || null,
      });
      leave();
    } catch {
      Alert.alert('Couldn’t save', 'Check your connection and try again.');
    }
  }

  // Newest plans first, so the one you just got back from is near the front.
  const plans = [...trips].sort((a, b) => (b.start_date ?? '').localeCompare(a.start_date ?? ''));

  return (
    <View style={styles.page}>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingTop: insets.top + 12, paddingBottom: insets.bottom + 40 }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Pressable accessibilityRole="button" onPress={leave} hitSlop={10} style={styles.back}>
          <ChevronLeft size={20} color={colors.textMuted} />
          <AppText style={styles.backText}>Cancel</AppText>
        </Pressable>
        <AppText style={styles.title}>Edit memory</AppText>

        {isLoading || !memory ? (
          <LoadingScreen variant="page" style={{ marginTop: 16 }} />
        ) : (
          <>
            <AppText style={styles.label}>TITLE</AppText>
            <TextInput
              value={title}
              onChangeText={setTitle}
              placeholder="What happened?"
              placeholderTextColor={colors.textSubtle}
              style={styles.input}
            />

            <AppText style={styles.label}>STORY</AppText>
            <TextInput
              value={description}
              onChangeText={setDescription}
              placeholder="A few lines to remember it by (optional)"
              placeholderTextColor={colors.textSubtle}
              style={[styles.input, styles.story]}
              multiline
              textAlignVertical="top"
            />

            <AppText style={styles.label}>DATE</AppText>
            <Pressable accessibilityRole="button" onPress={() => setPickingDate((v) => !v)} style={[styles.input, styles.dateRow]}>
              <AppText style={styles.dateText}>{format(memoryDate, 'EEEE, MMMM d, yyyy')}</AppText>
            </Pressable>
            {pickingDate && (
              <DateTimePicker
                value={memoryDate}
                mode="date"
                display={Platform.OS === 'ios' ? 'inline' : 'default'}
                onChange={(_, d) => {
                  if (Platform.OS !== 'ios') setPickingDate(false);
                  if (d) setMemoryDate(d);
                }}
              />
            )}

            <LocationSearch
              label="PLACE"
              labelStyle={styles.label}
              inputStyle={styles.input}
              placeholder="Search a place"
              locationName={locationName}
              latitude={latitude}
              longitude={longitude}
              onChangeLocationName={setLocationName}
              onChangeLatitude={setLatitude}
              onChangeLongitude={setLongitude}
            />

            {plans.length > 0 && (
              <>
                <AppText style={styles.label}>PART OF A PLAN?</AppText>
                <View style={styles.pills}>
                  {[{ id: null as number | null, title: 'None' }, ...plans.map((t) => ({ id: t.id as number | null, title: t.title }))].map((t) => {
                    const on = tripId === t.id;
                    return (
                      <Pressable
                        key={t.id ?? 'none'}
                        accessibilityRole="radio"
                        accessibilityState={{ selected: on }}
                        onPress={() => setTripId(t.id)}
                        style={[styles.pill, on && styles.pillOn]}
                      >
                        <AppText style={[styles.pillText, on && styles.pillTextOn]}>{t.title}</AppText>
                      </Pressable>
                    );
                  })}
                </View>
              </>
            )}

            <AppButton
              loading={update.isPending} title="Save changes"
              disabled={update.isPending}
              onPress={save}
              style={{ marginTop: spacing.xl }}
            />
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = themed(() => StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: 20 },
  back: { flexDirection: 'row', alignItems: 'center', gap: 2, alignSelf: 'flex-start', marginBottom: spacing.sm, marginLeft: -4 },
  backText: { fontSize: 16, lineHeight: 22, fontFamily: fonts.semibold, color: colors.textMuted },
  title: { fontSize: 30, lineHeight: 38, fontFamily: fonts.bold, color: colors.text, marginBottom: spacing.sm },
  label: { fontSize: 12, lineHeight: 16, fontFamily: fonts.semibold, color: colors.textSubtle, marginBottom: 6, marginTop: spacing.md, letterSpacing: 0.4 },
  input: {
    ...cardSurface,
    borderRadius: radius.md,
    paddingHorizontal: 16,
    height: 52,
    color: colors.text,
    fontFamily: fonts.regular,
    fontSize: 16,
  },
  story: { height: 120, paddingTop: 14, paddingBottom: 14, lineHeight: 22 },
  dateRow: { justifyContent: 'center' },
  dateText: { fontSize: 16, lineHeight: 22, color: colors.text },
  pills: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  pill: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: radius.full, borderWidth: 1, borderColor: colors.border },
  pillOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  pillText: { fontSize: 14, lineHeight: 20, fontFamily: fonts.regular, color: colors.textMuted },
  pillTextOn: { fontFamily: fonts.bold, color: colors.textInverse },
}));
