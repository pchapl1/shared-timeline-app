// After making a circle (Phillip's pick, Dec 9: "Celebrate, then invite"):
// the circle's photo in a sunset ring, then one clear Send invite with a
// preview of the message, a search bar for people on Timelines, and a quiet way on to the circle.

import { Pressable, ScrollView, Share, StyleSheet, View } from 'react-native';
import { Photo as Image } from '@/components/ui/Photo';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { format } from 'date-fns';
import { ChevronRight, Link2, Search } from 'lucide-react-native';

import { AppButton } from '@/components/ui/AppButton';
import { AppText } from '@/components/ui/AppText';
import { SunsetFill } from '@/components/ui/SunsetFill';
import type { JoinLink } from '@/services/circles';
import { colors } from '@/theme/colors';
import { themed } from '@/theme/scheme';
import { cardSurface } from '@/theme/surfaces';
import { radius } from '@/theme/radius';
import { spacing } from '@/theme/spacing';
import { fonts } from '@/theme/typography';

type Props = {
  id: number;
  name: string;
  link: JoinLink | null;
  photo: string | null;
  emoji: string;
  // e.g. "Together since", or null for kinds without a start date.
  sinceLabel: string | null;
  since: Date;
};

export function CircleReady({ id, name, link, photo, emoji, sinceLabel, since }: Props) {
  const insets = useSafeAreaInsets();
  const message = `Join ${name} on Timelines`;
  const host = link ? link.url.replace(/^https?:\/\//, '').split('/')[0] : '';

  const goToCircle = () => router.replace({ pathname: '/circles/[id]', params: { id: String(id) } });
  const findUsername = () => router.push({ pathname: '/circles/[id]/invite', params: { id: String(id) } });
  const sendInvite = () => link && Share.share({ message: `${message}: ${link.url}` });

  return (
    <View style={styles.page}>
      <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + 40, paddingBottom: insets.bottom + 24 }]}>
        <View style={styles.ring}>
          <SunsetFill />
          <View style={styles.photoWrap}>
            {photo ? (
              <Image source={{ uri: photo }} style={styles.photo} />
            ) : (
              <AppText style={styles.emoji}>{emoji}</AppText>
            )}
          </View>
        </View>

        <AppText style={styles.title}>{name} is ready</AppText>
        <AppText style={styles.subtitle}>
          {sinceLabel ? `${sinceLabel} ${format(since, 'MMMM yyyy')}` : 'Your new timeline starts here.'}
        </AppText>

        <View style={styles.card}>
          <AppText style={styles.cardTitle}>Invite your people</AppText>
          {link ? (
            <>
              <AppText style={styles.cardBody}>They tap the link and join {name}.</AppText>
              <View style={styles.bubble}>
                <AppText style={styles.bubbleText}>{message}</AppText>
                <View style={styles.bubbleLink}>
                  <Link2 size={13} color={colors.textSubtle} strokeWidth={2} />
                  <AppText style={styles.bubbleHost}>{host}</AppText>
                </View>
              </View>
              <AppButton title="Send invite" onPress={sendInvite} />
              <AppText style={styles.or}>or</AppText>
            </>
          ) : (
            <AppText style={styles.cardBody}>Add people by their username, or send a link later from the circle page.</AppText>
          )}
          <Pressable onPress={findUsername} style={styles.searchBar} accessibilityRole="search" accessibilityLabel="Search people to invite">
            <Search size={17} color={colors.textSubtle} strokeWidth={2} />
            <AppText style={styles.searchText} numberOfLines={1}>Search name or username</AppText>
          </Pressable>
        </View>

        <View style={{ flex: 1 }} />

        <Pressable onPress={goToCircle} style={styles.goOn} accessibilityRole="button" hitSlop={8}>
          <AppText style={styles.goOnText}>Go to {name}</AppText>
          <ChevronRight size={18} color={colors.text} strokeWidth={2} />
        </Pressable>
      </ScrollView>
    </View>
  );
}

const RING = 128;

const styles = themed(() => StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.background },
  content: { flexGrow: 1, paddingHorizontal: spacing.lg, alignItems: 'stretch' },
  ring: {
    alignSelf: 'center',
    width: RING,
    height: RING,
    borderRadius: RING / 2,
    overflow: 'hidden',
    padding: 5,
    marginBottom: spacing.md,
  },
  photoWrap: {
    flex: 1,
    borderRadius: RING / 2,
    borderWidth: 4,
    borderColor: colors.background,
    backgroundColor: colors.surfaceMuted,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  photo: { width: '100%', height: '100%' },
  emoji: { fontSize: 46, lineHeight: 58 },
  title: { fontSize: 30, lineHeight: 38, fontFamily: fonts.bold, color: colors.text, textAlign: 'center' },
  subtitle: { fontSize: 15, lineHeight: 21, color: colors.textMuted, textAlign: 'center', marginTop: 2 },
  card: { ...cardSurface, borderRadius: radius.xl, padding: spacing.lg, marginTop: spacing.xl },
  cardTitle: { fontSize: 19, lineHeight: 25, fontFamily: fonts.bold, color: colors.text },
  cardBody: { fontSize: 14, lineHeight: 20, color: colors.textMuted, marginTop: 2 },
  bubble: {
    alignSelf: 'flex-start',
    maxWidth: '88%',
    backgroundColor: colors.surfaceMuted,
    borderRadius: 18,
    borderBottomLeftRadius: 5,
    paddingVertical: 10,
    paddingHorizontal: 14,
    marginTop: spacing.md,
    marginBottom: spacing.md,
  },
  bubbleText: { fontSize: 15, lineHeight: 20, fontFamily: fonts.semibold, color: colors.text },
  bubbleLink: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 3 },
  bubbleHost: { fontSize: 12, lineHeight: 16, color: colors.textSubtle },
  or: { fontSize: 13, lineHeight: 18, color: colors.textSubtle, textAlign: 'center', marginTop: spacing.sm },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    height: 44,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceMuted,
    paddingHorizontal: 14,
    marginTop: spacing.sm,
  },
  searchText: { flex: 1, fontSize: 15, lineHeight: 20, color: colors.textSubtle },
  goOn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 2, paddingVertical: spacing.md, marginTop: spacing.lg },
  goOnText: { fontSize: 16, lineHeight: 22, fontFamily: fonts.bold, color: colors.text },
}));
