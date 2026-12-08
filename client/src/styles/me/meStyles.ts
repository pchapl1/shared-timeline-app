import { StyleSheet } from 'react-native';

import { brand, colors, withAlpha } from '@/theme/colors';
import { themed } from '@/theme/scheme';
import { cardSurface } from '@/theme/surfaces';
import { radius } from '@/theme/radius';
import { spacing } from '@/theme/spacing';
import { fonts } from '@/theme/typography';

export const meStyles = themed(() => StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { paddingBottom: 170 },

  cover: { height: 250, backgroundColor: colors.surfaceMuted, overflow: 'hidden' },
  coverImage: { ...StyleSheet.absoluteFillObject },
  gear: {
    position: 'absolute', right: 20, top: 56, width: 42, height: 42, borderRadius: 21,
    backgroundColor: withAlpha(brand.night, 0.6), alignItems: 'center', justifyContent: 'center',
  },

  who: { flexDirection: 'row', alignItems: 'flex-start', gap: 14, marginTop: -40, paddingHorizontal: 20 },
  avatar: {
    width: 96, height: 96, borderRadius: 48, borderWidth: 3, borderColor: colors.background,
    backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', overflow: 'hidden',
  },
  avatarImage: { width: '100%', height: '100%' },
  avatarLetter: { fontSize: 40, fontFamily: fonts.bold, color: colors.textInverse },
  name: { fontSize: 28, fontFamily: fonts.bold, color: colors.text },
  meta: { fontSize: 13, color: colors.textMuted },
  bio: { fontSize: 15, color: colors.text, paddingHorizontal: 20, marginTop: spacing.md },

  card: {
    marginHorizontal: 20, marginTop: spacing.md, ...cardSurface,
    borderRadius: radius.lg, padding: 16,
  },
  kicker: { fontSize: 12, fontFamily: fonts.bold, color: colors.primary, letterSpacing: 0.6 },
  yearTitle: { fontSize: 21, fontFamily: fonts.bold, color: colors.text, marginTop: 4, marginBottom: 12 },
  yearPhotos: { flexDirection: 'row', gap: 8 },
  yearPhoto: { flex: 1, height: 74, borderRadius: 12, backgroundColor: colors.surfaceMuted, overflow: 'hidden' },
  yearLine: { fontSize: 13, color: colors.textMuted, marginTop: 10 },
  link: { fontSize: 14, fontFamily: fonts.bold, color: colors.primary, marginTop: 8 },

  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, paddingHorizontal: 20, marginTop: spacing.md },
  tile: {
    width: '47.5%', minHeight: 128, ...cardSurface, borderRadius: radius.lg,
    padding: 14, justifyContent: 'space-between',
  },
  tileIcon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  tileTitle: { fontSize: 16, fontFamily: fonts.bold, color: colors.text, marginTop: 12 },
  tileMeta: { fontSize: 12, color: colors.textSubtle, marginTop: 2 },

  // Settings pages
  page: { flex: 1, backgroundColor: colors.background },
  pageContent: { paddingTop: 60, paddingHorizontal: 20, paddingBottom: 80 },
  back: { flexDirection: 'row', alignItems: 'center', gap: 2, marginBottom: 6 },
  backText: { fontSize: 14, color: colors.textSubtle },
  pageTitle: { fontSize: 30, fontFamily: fonts.bold, color: colors.text, marginBottom: spacing.sm },
  group: { fontSize: 12, fontFamily: fonts.bold, color: colors.textSubtle, letterSpacing: 0.6, marginTop: spacing.lg, marginBottom: 6 },
  list: { ...cardSurface, borderRadius: radius.lg, paddingHorizontal: 16 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 13, borderBottomWidth: 1, borderBottomColor: colors.border },
  rowLast: { borderBottomWidth: 0 },
  rowIcon: { width: 34, height: 34, borderRadius: 10, backgroundColor: colors.surfaceMuted, alignItems: 'center', justifyContent: 'center' },
  rowTitle: { fontSize: 15, fontFamily: fonts.semibold, color: colors.text },
  rowMeta: { fontSize: 12, color: colors.textSubtle, marginTop: 1 },
  note: { fontSize: 12, color: colors.textSubtle, marginTop: 8, lineHeight: 17 },

  input: {
    backgroundColor: colors.surfaceMuted, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border,
    paddingHorizontal: 14, paddingVertical: 12, fontSize: 16, color: colors.text, fontFamily: fonts.regular,
    marginBottom: spacing.sm,
  },
  label: { fontSize: 12, fontFamily: fonts.semibold, color: colors.textSubtle, marginBottom: 6, marginTop: 6 },
  photoPick: { alignItems: 'center', marginVertical: spacing.md },
  photoLink: { fontSize: 14, fontFamily: fonts.bold, color: colors.primary, marginTop: 10 },
  coverGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  coverThumb: { width: '31.5%', aspectRatio: 1, borderRadius: 12, overflow: 'hidden', borderWidth: 3, borderColor: 'transparent' },
  coverThumbOn: { borderColor: colors.primary },

  danger: { backgroundColor: colors.danger, borderRadius: radius.lg, paddingVertical: 15, alignItems: 'center', marginTop: spacing.md },
  dangerText: { fontSize: 16, fontFamily: fonts.bold, color: colors.text },
  body: { fontSize: 15, color: colors.text, lineHeight: 22 },

  // Year page
  bigNumber: { fontSize: 40, fontFamily: fonts.bold, color: colors.text },
  yearSwitch: {
    flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', marginTop: 8,
    borderRadius: 999, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface,
  },
  yearSwitchSide: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 12, paddingVertical: 7 },
  yearSwitchText: { fontSize: 14, fontFamily: fonts.semibold, color: colors.textMuted },
  yearSwitchDivider: { width: 1, alignSelf: 'stretch', backgroundColor: colors.border },
  statGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: spacing.md },
  stat: { width: '47.5%', ...cardSurface, borderRadius: radius.lg, padding: 14 },
  statNumber: { fontSize: 30, fontFamily: fonts.bold, color: colors.primary },
  statLabel: { fontSize: 13, color: colors.textSubtle },
  photoWall: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: spacing.md },
  wallPhoto: { width: '32%', aspectRatio: 1, borderRadius: 10, overflow: 'hidden', backgroundColor: colors.surfaceMuted },
}));
