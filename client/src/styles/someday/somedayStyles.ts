import { StyleSheet } from 'react-native';

import { brand, colors } from '@/theme/colors';
import { themed } from '@/theme/scheme';
import { radius } from '@/theme/radius';
import { spacing } from '@/theme/spacing';
import { fonts } from '@/theme/typography';

export const somedayStyles = themed(() => StyleSheet.create({
  subtitle: {
    fontSize: 13,
    color: colors.textMuted,
    marginTop: spacing.sm,
  },

  toolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginTop: spacing.md,
    marginBottom: 4,
  },

  orderText: {
    fontSize: 12,
    color: colors.textSubtle,
    flex: 1,
  },

  linkText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.primary,
  },

  addButton: {
    overflow: 'hidden',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: radius.full,
    backgroundColor: colors.primary,
  },

  addButtonText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textInverse,
  },

  row: {
    height: 76,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.background,
  },

  rowDragging: {
    backgroundColor: colors.surfaceMuted,
    borderRadius: radius.md,
    paddingHorizontal: 8,
    shadowColor: colors.shadow,
    shadowOpacity: 0.4,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
  },

  rowMain: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },

  icon: {
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },

  title: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
  },

  meta: {
    fontSize: 12,
    color: colors.textSubtle,
    marginTop: 2,
  },

  heart: {
    alignItems: 'center',
    minWidth: 30,
  },

  heartCount: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSubtle,
  },

  handle: {
    width: 30,
    height: 60,
    alignItems: 'center',
    justifyContent: 'center',
  },

  doneHeader: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.success,
    marginTop: spacing.lg,
    letterSpacing: 0.5,
  },

  empty: {
    alignItems: 'center',
    gap: 6,
    paddingVertical: spacing.xl,
  },

  // Add sheet
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.surfaceMuted,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 14,
  },

  searchInput: {
    flex: 1,
    paddingVertical: 13,
    fontSize: 16,
    color: colors.text,
    fontFamily: fonts.regular,
  },

  resultLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSubtle,
    marginTop: spacing.md,
    marginBottom: 2,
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
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },

  input: {
    backgroundColor: colors.surfaceMuted,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    color: colors.text,
    fontFamily: fonts.regular,
    marginBottom: spacing.sm,
  },

  notes: {
    minHeight: 90,
    textAlignVertical: 'top',
  },

  fieldLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSubtle,
    marginBottom: 6,
    marginTop: 4,
  },

  // Celebration
  celebrate: {
    alignItems: 'center',
    paddingTop: spacing.sm,
    paddingBottom: spacing.md,
  },

  celebrateBadge: {
    width: 84,
    height: 84,
    borderRadius: 42,
    backgroundColor: colors.success,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
    shadowColor: colors.success,
    shadowOpacity: 0.8,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 0 },
  },

  celebrateTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.text,
    textAlign: 'center',
  },

  celebrateText: {
    fontSize: 14,
    color: colors.textMuted,
    marginTop: 4,
    textAlign: 'center',
  },

  notNow: {
    alignSelf: 'center',
    paddingVertical: spacing.md,
  },

  notNowText: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.textMuted,
  },

  // Nearby banner
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: radius.lg,
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: brand.violet,
    marginBottom: spacing.md,
  },

  bannerMain: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },

  bannerTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.onImage,
  },

  bannerText: {
    fontSize: 12,
    color: colors.textMuted,
  },
}));
