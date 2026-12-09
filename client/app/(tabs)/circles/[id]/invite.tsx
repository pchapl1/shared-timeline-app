// Find people to invite, Instagram-style (Phillip, Dec 9): the search bar is
// the first thing on screen and already focused, results appear as you type
// (start of a username or any part of a name, never emails), each with a
// photo, name and @username, and Invite right on the row.

import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Image, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Search, X } from 'lucide-react-native';

import { AppText } from '@/components/ui/AppText';
import { createCircleInvite, searchUsers, type PersonResult } from '@/services/api';
import { colors, personTints } from '@/theme/colors';
import { themed } from '@/theme/scheme';
import { radius } from '@/theme/radius';
import { spacing } from '@/theme/spacing';
import { fonts } from '@/theme/typography';

export default function InviteMemberScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const circleId = Number(id);
  const insets = useSafeAreaInsets();

  const [query, setQuery] = useState('');
  const [results, setResults] = useState<PersonResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [invited, setInvited] = useState<Record<number, PersonResult>>({});
  const [sending, setSending] = useState<number | null>(null);
  const latest = useRef('');

  // Search a moment after typing stops; ignore answers to older text.
  useEffect(() => {
    const text = query.trim().replace(/^@/, '');
    latest.current = text;
    if (text.length < 2) {
      setResults([]);
      setSearching(false);
      return;
    }
    setSearching(true);
    const timer = setTimeout(async () => {
      try {
        const rows = await searchUsers(text, circleId);
        if (latest.current === text) setResults(rows);
      } catch {
        if (latest.current === text) setResults([]);
      } finally {
        if (latest.current === text) setSearching(false);
      }
    }, 220);
    return () => clearTimeout(timer);
  }, [query, circleId]);

  async function invite(person: PersonResult) {
    if (sending || invited[person.id] || person.status) return;
    setSending(person.id);
    try {
      await createCircleInvite(circleId, person.id);
      setInvited((all) => ({ ...all, [person.id]: person }));
    } catch (error: any) {
      Alert.alert('Invite not sent', error?.response?.data?.error || 'Check your connection and try again.');
    } finally {
      setSending(null);
    }
  }

  const done = () =>
    router.canGoBack() ? router.back() : router.replace({ pathname: '/circles/[id]', params: { id: String(circleId) } });

  const text = query.trim().replace(/^@/, '');
  const invitedList = Object.values(invited);

  return (
    <View style={[styles.page, { paddingTop: insets.top + 8 }]}>
      <View style={styles.top}>
        <View style={styles.searchBar}>
          <Search size={18} color={colors.textSubtle} strokeWidth={2} />
          <TextInput
            autoFocus
            value={query}
            onChangeText={setQuery}
            placeholder="Search"
            placeholderTextColor={colors.textSubtle}
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="search"
            clearButtonMode="never"
            style={styles.searchInput}
          />
          {searching ? (
            <ActivityIndicator size="small" color={colors.textSubtle} />
          ) : query ? (
            <Pressable onPress={() => setQuery('')} hitSlop={10} accessibilityLabel="Clear search">
              <View style={styles.clear}>
                <X size={12} color={colors.surface} strokeWidth={3} />
              </View>
            </Pressable>
          ) : null}
        </View>
        <Pressable onPress={done} hitSlop={10} accessibilityRole="button">
          <AppText style={styles.doneText}>Done</AppText>
        </Pressable>
      </View>

      <FlatList
        data={text.length >= 2 ? results : []}
        keyExtractor={(p) => String(p.id)}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={{ paddingBottom: insets.bottom + 40 }}
        ListHeaderComponent={
          invitedList.length > 0 && text.length < 2 ? (
            <View style={styles.section}>
              <AppText style={styles.sectionTitle}>Invited just now</AppText>
              {invitedList.map((p) => (
                <PersonRow key={p.id} person={{ ...p, status: 'invited' }} />
              ))}
            </View>
          ) : null
        }
        renderItem={({ item }) => (
          <PersonRow
            person={invited[item.id] ? { ...item, status: 'invited' } : item}
            busy={sending === item.id}
            onInvite={() => invite(item)}
          />
        )}
        ListEmptyComponent={
          text.length < 2 ? (
            invitedList.length ? null : (
              <AppText style={styles.hint}>Search by name or username.</AppText>
            )
          ) : searching ? null : (
            <AppText style={styles.hint}>No one found for “{text}”.</AppText>
          )
        }
      />
    </View>
  );
}

function PersonRow({ person, busy, onInvite }: { person: PersonResult; busy?: boolean; onInvite?: () => void }) {
  const tint = personTints[person.id % personTints.length];
  const label = person.status === 'member' ? 'In circle' : person.status === 'invited' ? 'Invited' : 'Invite';
  const active = !person.status;

  return (
    <Pressable style={styles.row} onPress={active ? onInvite : undefined} disabled={!active || busy}>
      {person.photo_url ? (
        <Image source={{ uri: person.photo_url }} style={styles.avatar} />
      ) : (
        <View style={[styles.avatar, { backgroundColor: tint, alignItems: 'center', justifyContent: 'center' }]}>
          <AppText style={styles.initial}>{(person.name || person.username).charAt(0).toUpperCase()}</AppText>
        </View>
      )}
      <View style={{ flex: 1 }}>
        <AppText style={styles.username} numberOfLines={1}>{person.username}</AppText>
        {person.name ? <AppText style={styles.name} numberOfLines={1}>{person.name}</AppText> : null}
      </View>
      <View style={[styles.pill, active ? styles.pillOn : styles.pillOff]}>
        {busy ? (
          <ActivityIndicator size="small" color={colors.textInverse} />
        ) : (
          <AppText style={[styles.pillText, { color: active ? colors.textInverse : colors.textMuted }]}>{label}</AppText>
        )}
      </View>
    </Pressable>
  );
}

const styles = themed(() => StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.background },
  top: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingHorizontal: spacing.md, paddingBottom: spacing.sm },
  searchBar: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    height: 40,
    borderRadius: radius.sm,
    backgroundColor: colors.surfaceMuted,
    paddingHorizontal: 12,
  },
  searchInput: { flex: 1, height: 40, color: colors.text, fontFamily: fonts.regular, fontSize: 16 },
  clear: { width: 18, height: 18, borderRadius: 9, backgroundColor: colors.textSubtle, alignItems: 'center', justifyContent: 'center' },
  doneText: { fontSize: 16, lineHeight: 22, fontFamily: fonts.semibold, color: colors.text },
  section: { paddingTop: spacing.sm },
  sectionTitle: { fontSize: 15, lineHeight: 20, fontFamily: fonts.bold, color: colors.text, paddingHorizontal: spacing.md, marginBottom: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: spacing.md, paddingVertical: 9 },
  avatar: { width: 48, height: 48, borderRadius: 24 },
  initial: { fontSize: 18, lineHeight: 24, fontFamily: fonts.bold, color: colors.onImage },
  username: { fontSize: 15, lineHeight: 20, fontFamily: fonts.semibold, color: colors.text },
  name: { fontSize: 14, lineHeight: 19, color: colors.textMuted },
  pill: { minWidth: 84, height: 32, borderRadius: 9, paddingHorizontal: 14, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  pillOn: { backgroundColor: colors.primary },
  pillOff: { backgroundColor: colors.surfaceMuted },
  pillText: { fontSize: 14, lineHeight: 18, fontFamily: fonts.semibold },
  hint: { fontSize: 15, lineHeight: 21, color: colors.textMuted, textAlign: 'center', marginTop: spacing.xl, paddingHorizontal: spacing.lg },
}));
