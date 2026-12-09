// New circle, one screen: name, kind, an optional small photo, then the
// invite link right away so you can text it.

import { useState } from 'react';
import { Alert, Image, Platform, Pressable, ScrollView, Share, TextInput, View } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import * as ImagePicker from 'expo-image-picker';
import { router, useLocalSearchParams } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';
import { Camera, Link2 } from 'lucide-react-native';

import { AppButton } from '@/components/ui/AppButton';
import { AppText } from '@/components/ui/AppText';
import { BackLink } from '@/components/me/PageBits';
import { api } from '@/services/api';
import { buildCircleFormData, getJoinLink, getJustMeCircle, type JoinLink } from '@/services/circles';
import { meStyles as styles } from '@/styles/me/meStyles';
import { colors } from '@/theme/colors';
import { fonts } from '@/theme/typography';

const KINDS = [
  { value: 'couple', label: '💞 Partner', since: 'Together since' },
  { value: 'family', label: '🏡 Family', since: null },
  { value: 'friends', label: '🎉 Friends', since: 'Friends since' },
  { value: 'travel_group', label: '🧭 Trip group', since: null },
  { value: 'solo', label: '🙋 Just me', since: null },
];

export default function CreateCircleScreen() {
  const params = useLocalSearchParams<{ kind?: string }>();
  const qc = useQueryClient();
  const [name, setName] = useState('');
  const [kind, setKind] = useState(params.kind && KINDS.some((k) => k.value === params.kind) ? params.kind : 'couple');
  const [photo, setPhoto] = useState<string | null>(null);
  const [since, setSince] = useState(new Date());
  const [pickingDate, setPickingDate] = useState(false);
  const [saving, setSaving] = useState(false);
  const [created, setCreated] = useState<{ id: number; name: string; link: JoinLink | null } | null>(null);

  const sinceLabel = KINDS.find((k) => k.value === kind)?.since;

  async function pickPhoto() {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.8,
    });
    if (!result.canceled) setPhoto(result.assets[0].uri);
  }

  async function create() {
    if (kind === 'solo') {
      const c = await getJustMeCircle();
      qc.invalidateQueries({ queryKey: ['circles'] });
      router.replace({ pathname: '/circles/[id]', params: { id: String(c.id) } });
      return;
    }
    const trimmed = name.trim();
    if (!trimmed) {
      Alert.alert('Give it a name', 'Like “Us”, “Family” or “Ski crew”.');
      return;
    }
    setSaving(true);
    try {
      const fields = { name: trimmed, circle_type: kind, start_date: format(since, 'yyyy-MM-dd') };
      const response = photo
        ? await api.post('/circles/', buildCircleFormData({ ...fields, avatarUri: photo }), {
            headers: { 'Content-Type': 'multipart/form-data' },
          })
        : await api.post('/circles/', fields);
      qc.invalidateQueries({ queryKey: ['circles'] });
      const link = await getJoinLink(response.data.id).catch(() => null);
      setCreated({ id: response.data.id, name: trimmed, link });
    } catch {
      Alert.alert('Could not make the circle', 'Check your connection and try again.');
    } finally {
      setSaving(false);
    }
  }

  const done = () => created && router.replace({ pathname: '/circles/[id]', params: { id: String(created.id) } });

  if (created) {
    return (
      <View style={styles.page}>
        <ScrollView contentContainerStyle={styles.pageContent}>
          <AppText style={styles.pageTitle}>{created.name} is ready</AppText>
          <AppText style={[styles.note, { marginTop: 0, marginBottom: 18, fontSize: 15 }]}>
            Invite people now, or later from the circle page.
          </AppText>
          {!!created.link && (
            <View style={[styles.list, { padding: 16 }]}>
              <AppText style={styles.rowTitle}>Invite with a link</AppText>
              <AppText style={styles.rowMeta}>{created.link.url} · works in Messages</AppText>
              <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}>
                <AppButton
                  title="Share link"
                  style={{ flex: 1 }}
                  onPress={() => Share.share({ message: `Join ${created.name} on Timelines: ${created.link!.url}` })}
                />
                <AppButton
                  title="Find username"
                  variant="secondary"
                  style={{ flex: 1 }}
                  onPress={() => router.push({ pathname: '/circles/[id]/invite', params: { id: String(created.id) } })}
                />
              </View>
            </View>
          )}
          <AppButton title="Done" variant="ghost" style={{ marginTop: 16 }} onPress={done} />
        </ScrollView>
      </View>
    );
  }

  return (
    <View style={styles.page}>
      <ScrollView contentContainerStyle={styles.pageContent} keyboardShouldPersistTaps="handled">
        <BackLink label="Circles" />
        <AppText style={styles.pageTitle}>New circle</AppText>

        <View style={{ flexDirection: 'row', gap: 14, alignItems: 'center', marginBottom: 14 }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Choose a photo"
            onPress={pickPhoto}
            style={{ width: 72, height: 72, borderRadius: 36, overflow: 'hidden', backgroundColor: colors.surfaceMuted, alignItems: 'center', justifyContent: 'center' }}
          >
            {photo ? <Image source={{ uri: photo }} style={{ width: 72, height: 72 }} /> : <Camera size={26} color={colors.textMuted} />}
          </Pressable>
          <View style={{ flex: 1 }}>
            <AppText style={styles.rowTitle}>{photo ? 'Change photo' : 'Add a photo'}</AppText>
            <AppText style={styles.rowMeta}>Optional. A selfie of you two works great.</AppText>
          </View>
        </View>

        {kind !== 'solo' && (
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder="Name it, like “Us” or “Ski crew”"
            placeholderTextColor={colors.textSubtle}
            style={styles.input}
            maxLength={60}
          />
        )}

        <AppText style={styles.label}>WHO IS IT WITH?</AppText>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 8 }}>
          {KINDS.map((k) => {
            const on = k.value === kind;
            return (
              <Pressable
                key={k.value}
                accessibilityRole="radio"
                accessibilityState={{ selected: on }}
                onPress={() => setKind(k.value)}
                style={{
                  paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999,
                  backgroundColor: on ? colors.primary : 'transparent', borderWidth: 1, borderColor: on ? colors.primary : colors.border,
                }}
              >
                <AppText style={{ fontSize: 14, fontFamily: on ? fonts.bold : fonts.regular, color: on ? colors.textInverse : colors.textMuted }}>
                  {k.label}
                </AppText>
              </Pressable>
            );
          })}
        </View>

        {sinceLabel && (
          <>
            <AppText style={styles.label}>{sinceLabel.toUpperCase()}</AppText>
            <Pressable accessibilityRole="button" onPress={() => setPickingDate((v) => !v)} style={styles.input}>
              <AppText style={{ color: colors.text, fontSize: 15 }}>{format(since, 'MMMM d, yyyy')}</AppText>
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
          </>
        )}

        {kind === 'solo' ? (
          <AppText style={[styles.note, { marginBottom: 12 }]}>
            Just me is your own space for solo trips and memories. You only ever have one.
          </AppText>
        ) : (
          <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center', marginTop: 10, marginBottom: 12 }}>
            <Link2 size={16} color={colors.textSubtle} />
            <AppText style={styles.rowMeta}>Next you’ll get a link to invite people</AppText>
          </View>
        )}

        <AppButton
          title={saving ? 'Making it…' : kind === 'solo' ? 'Open Just me' : 'Create circle'}
          disabled={saving}
          onPress={create}
        />
      </ScrollView>
    </View>
  );
}
