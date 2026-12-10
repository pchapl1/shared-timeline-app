// Edit a circle, in the same style as New circle (Phillip, Dec 9: the old
// page was unstyled): cover photo with the circle photo on it, name, who it's
// with, the date it started, Save, and a quiet Archive at the bottom.

import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Photo as Image } from '@/components/ui/Photo';
import { router, useLocalSearchParams } from 'expo-router';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { format, parseISO } from 'date-fns';
import { Camera, ImagePlus } from 'lucide-react-native';

import { AppButton } from '@/components/ui/AppButton';
import { AppText } from '@/components/ui/AppText';
import { SunsetFill } from '@/components/ui/SunsetFill';
import { BackLink } from '@/components/me/PageBits';
import { useCircle } from '@/hooks/circles/useCircle';
import { useUpdateCircle } from '@/hooks/circles/useUpdateCircle';
import { buildCircleFormData } from '@/services/circles';
import { colors } from '@/theme/colors';
import { themed } from '@/theme/scheme';
import { cardSurface } from '@/theme/surfaces';
import { radius } from '@/theme/radius';
import { spacing } from '@/theme/spacing';
import { fonts } from '@/theme/typography';
import { LoadingScreen } from '@/components/ui/loading';

// Same kinds as New circle. "Just me" isn't offered here: you only have one.
const KINDS = [
  { value: 'couple', label: '💞 Partner', since: 'Together since' },
  { value: 'family', label: '🏡 Family', since: 'Started' },
  { value: 'friends', label: '🎉 Friends', since: 'Friends since' },
  { value: 'travel_group', label: '🧭 Trip group', since: 'Started' },
];

function parseDay(value?: string | null) {
  if (!value) return new Date();
  const d = parseISO(value);
  return Number.isNaN(d.getTime()) ? new Date() : d;
}

export default function EditCircleScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const circleId = Number(id);
  const insets = useSafeAreaInsets();
  const { data: circle, isLoading } = useCircle(id);
  const update = useUpdateCircle(circleId);

  const [name, setName] = useState('');
  const [kind, setKind] = useState('couple');
  const [since, setSince] = useState(new Date());
  const [pickingDate, setPickingDate] = useState(false);
  const [avatarUri, setAvatarUri] = useState<string | null>(null);
  const [coverUri, setCoverUri] = useState<string | null>(null);

  useEffect(() => {
    if (!circle) return;
    setName(circle.name);
    setKind(circle.circle_type);
    setSince(parseDay(circle.start_date));
  }, [circle]);

  const solo = kind === 'solo';
  const sinceLabel = KINDS.find((k) => k.value === kind)?.since ?? 'Started';
  const cover = coverUri ?? circle?.cover_photo ?? null;
  const avatar = avatarUri ?? circle?.avatar ?? null;

  async function pick(aspect: [number, number], set: (uri: string) => void) {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'], allowsEditing: true, aspect, quality: 0.8,
    });
    if (!result.canceled) set(result.assets[0].uri);
  }

  async function save() {
    const trimmed = name.trim();
    if (!trimmed) {
      Alert.alert('Give it a name', 'Like “Us”, “Family” or “Ski crew”.');
      return;
    }
    try {
      await update.mutateAsync(
        buildCircleFormData({
          name: trimmed,
          circle_type: kind,
          start_date: format(since, 'yyyy-MM-dd'),
          avatarUri,
          coverPhotoUri: coverUri,
        }) as any,
      );
      router.canGoBack() ? router.back() : router.replace({ pathname: '/circles/[id]', params: { id: String(circleId) } });
    } catch {
      Alert.alert('Couldn’t save', 'Check your connection and try again.');
    }
  }

  function archive() {
    Alert.alert(`Archive ${name}?`, 'It moves out of your Circles list. Nothing is deleted, and you can bring it back later.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Archive',
        style: 'destructive',
        onPress: async () => {
          try {
            await update.mutateAsync({ is_archived: true });
            router.replace('/(tabs)/circles');
          } catch {
            Alert.alert('Couldn’t archive', 'Check your connection and try again.');
          }
        },
      },
    ]);
  }

  if (isLoading || !circle) {
    return (
      <View style={styles.page}>
        <LoadingScreen variant="page" style={{ paddingHorizontal: 20, paddingTop: 64 }} />
      </View>
    );
  }

  return (
    <View style={styles.page}>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingTop: insets.top + 12, paddingBottom: insets.bottom + 40 }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <BackLink label={circle.name} />
        <AppText style={styles.title}>Edit circle</AppText>

        {/* Cover with the circle photo sitting on its bottom edge, like the circle page. */}
        <View style={styles.photos}>
          <Pressable onPress={() => pick([16, 9], setCoverUri)} style={styles.cover} accessibilityRole="button" accessibilityLabel="Change cover photo">
            {cover ? (
              <Image source={{ uri: cover }} style={StyleSheet.absoluteFill} contentFit="cover" />
            ) : (
              <SunsetFill />
            )}
            <View style={styles.coverChip}>
              <ImagePlus size={15} color={colors.onImage} strokeWidth={2} />
              <AppText style={styles.coverChipText}>{cover ? 'Change cover' : 'Add a cover'}</AppText>
            </View>
          </Pressable>
          <Pressable onPress={() => pick([1, 1], setAvatarUri)} style={styles.avatar} accessibilityRole="button" accessibilityLabel="Change circle photo">
            {avatar ? (
              <Image source={{ uri: avatar }} style={styles.avatarImage} contentFit="cover" />
            ) : (
              <AppText style={styles.avatarEmoji}>{(KINDS.find((k) => k.value === kind)?.label ?? '🙋').split(' ')[0]}</AppText>
            )}
            <View style={styles.cameraBadge}>
              <Camera size={14} color={colors.textInverse} strokeWidth={2.2} />
            </View>
          </Pressable>
        </View>

        {!solo && (
          <>
            <AppText style={styles.label}>NAME</AppText>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="Like “Us” or “Ski crew”"
              placeholderTextColor={colors.textSubtle}
              style={styles.input}
              maxLength={60}
            />

            <AppText style={styles.label}>WHO IS IT WITH?</AppText>
            <View style={styles.pills}>
              {KINDS.map((k) => {
                const on = k.value === kind;
                return (
                  <Pressable
                    key={k.value}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: on }}
                    onPress={() => setKind(k.value)}
                    style={[styles.pill, on && styles.pillOn]}
                  >
                    <AppText style={[styles.pillText, on && styles.pillTextOn]}>{k.label}</AppText>
                  </Pressable>
                );
              })}
            </View>
          </>
        )}

        <AppText style={styles.label}>{sinceLabel.toUpperCase()}</AppText>
        <Pressable accessibilityRole="button" onPress={() => setPickingDate((v) => !v)} style={[styles.input, styles.dateRow]}>
          <AppText style={styles.dateText}>{format(since, 'MMMM d, yyyy')}</AppText>
        </Pressable>
        {pickingDate && (
          <DateTimePicker
            value={since}
            mode="date"
            maximumDate={new Date()}
            display={Platform.OS === 'ios' ? 'inline' : 'default'}
            onChange={(_, d) => {
              if (Platform.OS !== 'ios') setPickingDate(false);
              if (d) setSince(d);
            }}
          />
        )}

        <AppButton
          loading={update.isPending} title={'Save changes'}
          disabled={update.isPending}
          onPress={save}
          style={{ marginTop: spacing.lg }}
        />

        {!solo && (
          <Pressable onPress={archive} style={styles.archive} accessibilityRole="button" hitSlop={8}>
            <AppText style={styles.archiveText}>Archive this circle</AppText>
          </Pressable>
        )}
      </ScrollView>
    </View>
  );
}

const AVATAR = 88;

const styles = themed(() => StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.background },
  center: { alignItems: 'center', justifyContent: 'center' },
  content: { paddingHorizontal: 20 },
  title: { fontSize: 30, lineHeight: 38, fontFamily: fonts.bold, color: colors.text, marginBottom: spacing.md },
  photos: { marginBottom: AVATAR / 2 + spacing.sm },
  cover: {
    height: 150,
    borderRadius: radius.lg,
    overflow: 'hidden',
    backgroundColor: colors.surfaceMuted,
    justifyContent: 'flex-end',
    alignItems: 'flex-end',
    padding: 10,
  },
  coverChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.full,
    backgroundColor: colors.modalButton,
  },
  coverChipText: { fontSize: 13, lineHeight: 17, fontFamily: fonts.semibold, color: colors.onImage },
  avatar: {
    position: 'absolute',
    left: 16,
    bottom: -AVATAR / 2,
    width: AVATAR,
    height: AVATAR,
    borderRadius: AVATAR / 2,
    borderWidth: 4,
    borderColor: colors.background,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'visible',
  },
  // The ring stays unclipped so the camera badge can overhang it, so the
  // photo rounds itself (it showed square, Dec 10).
  avatarImage: { ...StyleSheet.absoluteFillObject, borderRadius: AVATAR / 2 - 4 },
  avatarEmoji: { fontSize: 34, lineHeight: 44 },
  cameraBadge: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.primary,
    borderWidth: 2,
    borderColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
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
  dateRow: { justifyContent: 'center' },
  dateText: { fontSize: 16, lineHeight: 22, color: colors.text },
  pills: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  pill: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: radius.full, borderWidth: 1, borderColor: colors.border },
  pillOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  pillText: { fontSize: 14, lineHeight: 20, fontFamily: fonts.regular, color: colors.textMuted },
  pillTextOn: { fontFamily: fonts.bold, color: colors.textInverse },
  archive: { alignSelf: 'center', marginTop: spacing.xl, paddingVertical: 6 },
  archiveText: { fontSize: 15, lineHeight: 20, fontFamily: fonts.semibold, color: colors.danger },
}));
