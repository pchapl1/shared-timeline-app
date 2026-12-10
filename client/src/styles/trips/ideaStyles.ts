import { StyleSheet } from 'react-native';

import { brand, colors, withAlpha } from '@/theme/colors';
import { themed } from '@/theme/scheme';
import { cardSurface } from '@/theme/surfaces';
import { radius } from '@/theme/radius';
import { spacing } from '@/theme/spacing';

export const ideaStyles = themed(() => StyleSheet.create({
  // Faces of who hearted
  faces: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  face: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.background,
  },

  faceText: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.onImage,
  },

  // Tags
  tags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 6,
  },

  tag: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.full,
    backgroundColor: colors.surfaceMuted,
  },

  tagText: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.textMuted,
  },

  tagStrong: {
    backgroundColor: colors.primarySoft,
  },

  tagStrongText: {
    color: colors.primary,
  },

  // Search
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceMuted,
    marginBottom: spacing.sm,
  },

  searchInput: {
    flex: 1,
    paddingVertical: 14,
    color: colors.text,
    fontSize: 16,
  },

  result: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },

  resultIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },

  resultName: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.text,
  },

  resultAddress: {
    fontSize: 12,
    color: colors.textSubtle,
    marginTop: 1,
  },

  linkButton: {
    paddingVertical: 12,
    alignItems: 'center',
  },

  linkButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.primary,
  },

  picked: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.primary,
    marginBottom: spacing.md,
  },

  hikeRow: {
    flexDirection: 'row',
    gap: 8,
  },

  hikeInput: {
    flex: 1,
    minWidth: 0,
    paddingHorizontal: 12,
  },

  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: spacing.md,
  },

  toggleText: {
    flex: 1,
    fontSize: 14,
    color: colors.textMuted,
  },

  // Ideas list
  viewToggle: {
    flexDirection: 'row',
    gap: 14,
  },

  toolbarHint: {
    flex: 1,
    fontSize: 13,
    color: colors.textSubtle,
  },

  addMain: {
    overflow: 'hidden',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: spacing.lg,
    paddingVertical: 15,
    borderRadius: radius.full,
  },

  addMainText: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.textInverse,
  },

  viewToggleButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.full,
  },

  viewToggleActive: {
    backgroundColor: colors.surfaceMuted,
  },

  viewToggleText: {
    fontSize: 14,
    fontWeight: '500',
    color: colors.textSubtle,
  },

  viewToggleTextActive: {
    fontWeight: '700',
    color: colors.text,
  },

  toolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },

  heartColumn: {
    alignItems: 'flex-end',
    gap: 4,
  },

  doneBadge: {
    position: 'absolute',
    right: -4,
    bottom: -4,
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.success,
    borderWidth: 2,
    borderColor: colors.background,
  },

  rowDone: {
    opacity: 0.6,
  },

  groupLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textSubtle,
    marginTop: spacing.lg,
  },

  // Near you now
  nearCard: {
    padding: spacing.md,
    borderRadius: radius.lg,
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: colors.primary,
    marginBottom: spacing.md,
    gap: 10,
  },

  nearTitle: {
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    color: colors.primary,
  },

  nearRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },

  nearName: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.text,
  },

  nearMeta: {
    fontSize: 12,
    color: colors.textMuted,
  },

  // Map
  map: {
    height: 420,
    borderRadius: radius.lg,
    overflow: 'hidden',
    backgroundColor: colors.surface,
  },

  pin: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.onImage,
  },

  mapHint: {
    fontSize: 12,
    color: colors.textSubtle,
    marginTop: 8,
    textAlign: 'center',
  },
}));

export const ideaPageStyles = themed(() => StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },

  content: {
    paddingBottom: 190,
  },

  hero: {
    paddingTop: 100,
    paddingHorizontal: 20,
    paddingBottom: 22,
    gap: 6,
  },

  topRow: {
    position: 'absolute',
    top: 54,
    left: 20,
    right: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },

  roundButton: {
    width: 40,
    height: 40,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: withAlpha(brand.night, 0.45),
  },

  heroKicker: {
    fontSize: 14,
    color: colors.onImage,
    opacity: 0.9,
  },

  heroTitle: {
    fontSize: 32,
    lineHeight: 38,
    fontWeight: '700',
    letterSpacing: -0.6,
    color: colors.onImage,
  },

  heartRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 8,
  },

  heartPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radius.full,
    backgroundColor: withAlpha(brand.night, 0.4),
  },

  heartPillText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.onImage,
  },

  body: {
    paddingHorizontal: 20,
    gap: spacing.md,
    marginTop: spacing.md,
  },

  card: {
    padding: spacing.md,
    borderRadius: radius.lg,
    ...cardSurface,
    gap: 10,
  },

  cardLabel: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    color: colors.textSubtle,
  },

  cardText: {
    fontSize: 15,
    color: colors.text,
  },

  cardMuted: {
    fontSize: 13,
    color: colors.textMuted,
  },

  miniMap: {
    height: 140,
    borderRadius: radius.md,
    overflow: 'hidden',
    backgroundColor: colors.surfaceMuted,
  },

  actions: {
    flexDirection: 'row',
    gap: 8,
  },

  action: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
    paddingVertical: 10,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceMuted,
  },

  actionText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.text,
  },

  bigButtons: {
    flexDirection: 'row',
    gap: 10,
  },

  bigButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: radius.full,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },

  bigButtonPrimary: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },

  bigButtonDone: {
    backgroundColor: colors.success,
    borderColor: colors.success,
  },

  bigButtonText: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.text,
  },

  bigButtonTextDark: {
    color: colors.textInverse,
  },

  comment: {
    flexDirection: 'row',
    gap: 10,
    alignItems: 'flex-start',
  },

  commentName: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.text,
  },

  commentText: {
    fontSize: 14,
    color: colors.textMuted,
    marginTop: 1,
  },

  commentInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },

  commentInput: {
    flex: 1,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: radius.full,
    backgroundColor: colors.surfaceMuted,
    color: colors.text,
    fontSize: 15,
  },

  sendButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
  },

  ownerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 24,
    paddingVertical: spacing.sm,
  },

  ownerText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textMuted,
  },

  removeText: {
    color: colors.danger,
  },
}));
