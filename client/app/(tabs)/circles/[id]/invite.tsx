// Find people to invite, Instagram-style (Phillip, Dec 9): the search bar is
// the first thing on screen and already focused, results appear as you type
// (start of a username or any part of a name, never emails), each with a
// photo, name and @username, and Invite right on the row. Needs the server
// search from Dec 9 (name, photo_url, status in each result).

import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { Photo as Image } from '@/components/ui/Photo';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Check, ChevronLeft, Search, UserPlus, X } from 'lucide-react-native';

import { AppText } from '@/components/ui/AppText';
import { SunsetFill } from '@/components/ui/SunsetFill';
import { useCircle } from '@/hooks/circles/useCircle';
import { createCircleInvite, searchUsers, type PersonResult } from '@/services/api';
import { colors, personTints, withAlpha } from '@/theme/colors';
import { cardSurface } from '@/theme/surfaces';
import { themed } from '@/theme/scheme';
import { radius } from '@/theme/radius';
import { spacing } from '@/theme/spacing';
import { fonts } from '@/theme/typography';
import { LoadingDots } from '@/components/ui/loading';

export default function InviteMemberScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const circleId = Number(id);
  const insets = useSafeAreaInsets();
  const { data: circle } = useCircle(id);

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
      <View style={styles.header}>
        <Pressable onPress={done} hitSlop={10} accessibilityRole="button" accessibilityLabel="Back" style={styles.back}>
          <ChevronLeft size={24} color={colors.text} strokeWidth={2} />
        </Pressable>
        <AppText style={styles.title} numberOfLines={1}>
          Invite to {circle?.name ?? 'your circle'}
        </AppText>
      </View>

      <View style={styles.searchBar}>
        <Search size={18} color={colors.textSubtle} strokeWidth={2} />
        <TextInput
          autoFocus
          value={query}
          onChangeText={setQuery}
          placeholder="Search name or username"
          placeholderTextColor={colors.textSubtle}
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType="search"
          style={styles.searchInput}
        />
        {searching ? (
          <ActivityIndicator size="small" color={colors.textSubtle} />
        ) : query ? (
          <Pressable onPress={() => setQuery('')} hitSlop={10} accessibilityLabel="Clear search">
            <View style={styles.clear}>
              <X size={11} color={colors.surface} strokeWidth={3} />
            </View>
          </Pressable>
        ) : null}
      </View>

      <FlatList
        data={text.length >= 2 ? results : []}
        keyExtractor={(p) => String(p.id)}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={{ paddingHorizontal: spacing.md, paddingBottom: insets.bottom + 40 }}
        ItemSeparatorComponent={() => <View style={styles.sep} />}
        ListHeaderComponent={
          invitedList.length > 0 && text.length < 2 ? (
            <View style={styles.section}>
              <AppText style={styles.sectionTitle}>INVITED JUST NOW</AppText>
              {invitedList.map((p, i) => (
                <View key={p.id}>
                  {i > 0 && <View style={styles.sep} />}
                  <PersonRow person={{ ...p, status: 'invited' }} first={i === 0} last={i === invitedList.length - 1} />
                </View>
              ))}
            </View>
          ) : null
        }
        renderItem={({ item, index }) => (
          <PersonRow
            first={index === 0}
            last={index === results.length - 1}
            person={invited[item.id] ? { ...item, status: 'invited' } : item}
            busy={sending === item.id}
            onInvite={() => invite(item)}
          />
        )}
        ListEmptyComponent={
          text.length < 2 ? (
            invitedList.length ? null : (
              <View style={styles.empty}>
                <View style={styles.emptyIcon}>
                  <UserPlus size={26} color={colors.primary} strokeWidth={1.8} />
                </View>
                <AppText style={styles.emptyTitle}>Find your people</AppText>
                <AppText style={styles.hint}>Type a name or username. People you already share a circle with show first.</AppText>
              </View>
            )
          ) : searching ? null : (
            <View style={styles.empty}>
              <AppText style={styles.emptyTitle}>No one found</AppText>
              <AppText style={styles.hint}>Nobody matches “{text}”. Try their username, or send them a link from the circle page.</AppText>
            </View>
          )
        }
      />
    </View>
  );
}

function PersonRow({ person, busy, onInvite, first, last }: { person: PersonResult; busy?: boolean; onInvite?: () => void; first?: boolean; last?: boolean }) {
  const tint = personTints[person.id % personTints.length];
  const active = !person.status;

  return (
    <Pressable
      style={[styles.row, first && styles.rowFirst, last && styles.rowLast]}
      onPress={active ? onInvite : undefined}
      disabled={!active || busy}
    >
      {person.photo_url ? (
        <Image source={{ uri: person.photo_url }} style={styles.avatar} />
      ) : (
        <View style={[styles.avatar, { backgroundColor: withAlpha(tint, 0.18), alignItems: 'center', justifyContent: 'center' }]}>
          <AppText style={[styles.initial, { color: tint }]}>{(person.name || person.username).charAt(0).toUpperCase()}</AppText>
        </View>
      )}
      <View style={{ flex: 1 }}>
        <AppText style={styles.primary} numberOfLines={1}>{person.name || person.username}</AppText>
        <AppText style={styles.secondary} numberOfLines={1}>@{person.username}</AppText>
      </View>
      {active ? (
        <View style={[styles.pill, styles.pillOn]}>
          <SunsetFill />
          {busy ? <LoadingDots /> : <AppText style={styles.pillTextOn}>Invite</AppText>}
        </View>
      ) : (
        <View style={[styles.pill, styles.pillOff]}>
          <Check size={14} color={colors.textMuted} strokeWidth={2.4} />
          <AppText style={styles.pillTextOff}>{person.status === 'member' ? 'In circle' : 'Invited'}</AppText>
        </View>
      )}
    </Pressable>
  );
}

const styles = themed(() => StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.background },
  header: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: spacing.md - 4, marginBottom: spacing.md },
  back: { padding: 4 },
  title: { flex: 1, fontSize: 24, lineHeight: 30, fontFamily: fonts.bold, color: colors.text },
  searchBar: {
    ...cardSurface,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    height: 48,
    borderRadius: radius.full,
    paddingHorizontal: 16,
    marginHorizontal: spacing.md,
    marginBottom: spacing.md,
  },
  searchInput: {
    flex: 1,
    height: 48,
    color: colors.text,
    fontFamily: fonts.regular,
    fontSize: 16,
    ...({ outlineStyle: 'none' } as object),
  },
  clear: { width: 18, height: 18, borderRadius: 9, backgroundColor: colors.textSubtle, alignItems: 'center', justifyContent: 'center' },
  section: { marginBottom: spacing.md },
  sectionTitle: { fontSize: 13, lineHeight: 18, fontFamily: fonts.semibold, color: colors.textSubtle, letterSpacing: 0.4, marginBottom: 6, marginLeft: 4 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: colors.surface,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: colors.cardEdge,
  },
  rowFirst: { borderTopWidth: 1, borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg },
  rowLast: { borderBottomWidth: 1, borderBottomLeftRadius: radius.lg, borderBottomRightRadius: radius.lg },
  sep: { height: 1, backgroundColor: colors.border, marginLeft: 0 },
  avatar: { width: 46, height: 46, borderRadius: 23 },
  initial: { fontSize: 18, lineHeight: 24, fontFamily: fonts.bold },
  primary: { fontSize: 16, lineHeight: 21, fontFamily: fonts.semibold, color: colors.text },
  secondary: { fontSize: 13, lineHeight: 18, color: colors.textMuted },
  pill: { height: 34, minWidth: 92, borderRadius: radius.full, paddingHorizontal: 14, flexDirection: 'row', gap: 5, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  pillOn: { backgroundColor: colors.primary },
  pillOff: { borderWidth: 1, borderColor: colors.border },
  pillTextOn: { fontSize: 14, lineHeight: 18, fontFamily: fonts.bold, color: colors.textInverse },
  pillTextOff: { fontSize: 14, lineHeight: 18, fontFamily: fonts.semibold, color: colors.textMuted },
  empty: { alignItems: 'center', marginTop: spacing.xl, paddingHorizontal: spacing.lg },
  emptyIcon: { width: 64, height: 64, borderRadius: 32, backgroundColor: colors.primaryTint, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.md },
  emptyTitle: { fontSize: 18, lineHeight: 24, fontFamily: fonts.bold, color: colors.text, marginBottom: 4 },
  hint: { fontSize: 15, lineHeight: 21, color: colors.textMuted, textAlign: 'center' },
}));
