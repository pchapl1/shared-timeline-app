import { StyleSheet } from 'react-native';

import { brand, colors, withAlpha } from '@/theme/colors';
import { themed } from '@/theme/scheme';
import { radius } from '@/theme/radius';
import { spacing } from '@/theme/spacing';
import { fonts } from '@/theme/typography';

export const tripPageStyles = themed(() => StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },

  scrollContent: {
    paddingBottom: 190,
  },

  // Header
  header: {
    minHeight: 280,
    justifyContent: 'flex-end',
    paddingHorizontal: 20,
    paddingBottom: 22,
    overflow: 'hidden',
  },

  headerFill: {
    ...StyleSheet.absoluteFillObject,
  },

  headerTopRow: {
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

  headerBottom: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 12,
  },

  badge: {
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: withAlpha(brand.white, 0.95),
  },

  badgeNumber: {
    fontSize: 24,
    lineHeight: 28,
    fontWeight: '700',
    color: brand.orange,
  },

  badgeLabel: {
    fontSize: 11,
    color: brand.night,
    opacity: 0.7,
  },

  headerKicker: {
    fontSize: 15,
    color: colors.onImage,
    opacity: 0.9,
  },

  countdownRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginTop: 4,
  },

  countdownNumber: {
    fontSize: 84,
    lineHeight: 90,
    fontWeight: '700',
    letterSpacing: -3,
    color: colors.onImage,
  },

  countdownUnit: {
    fontSize: 22,
    fontWeight: '500',
    color: colors.onImage,
    marginLeft: 8,
  },

  headerTitle: {
    fontSize: 32,
    lineHeight: 38,
    fontWeight: '700',
    letterSpacing: -0.8,
    color: colors.onImage,
  },

  headerMeta: {
    fontSize: 15,
    color: colors.onImage,
    opacity: 0.85,
    marginTop: 2,
  },

  pillRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 14,
  },

  pill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.full,
    backgroundColor: withAlpha(brand.night, 0.38),
  },

  pillText: {
    fontSize: 13,
    color: colors.onImage,
  },

  // Tabs: quiet underline tabs, so the only loud thing on the page is
  // its one main button.
  tabs: {
    flexDirection: 'row',
    gap: 24,
    marginHorizontal: 20,
    marginTop: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },

  tab: {
    paddingVertical: 10,
    borderBottomWidth: 2.5,
    borderBottomColor: 'transparent',
    marginBottom: -1,
  },

  activeTab: {
    borderBottomColor: colors.primary,
  },

  tabText: {
    fontSize: 15,
    fontWeight: '500',
    color: colors.textSubtle,
  },

  activeTabText: {
    fontWeight: '700',
    color: colors.text,
  },

  // Tab body
  section: {
    paddingHorizontal: 20,
    paddingTop: spacing.md,
  },

  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },

  sectionHint: {
    fontSize: 13,
    color: colors.textSubtle,
    flex: 1,
    marginRight: spacing.sm,
  },

  addButton: {
    overflow: 'hidden',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radius.full,
    backgroundColor: colors.primary,
  },

  addButtonText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textInverse,
  },

  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },

  rowIcon: {
    width: 52,
    height: 52,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },

  rowText: {
    flex: 1,
  },

  rowTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.text,
  },

  rowMeta: {
    fontSize: 12,
    color: colors.textSubtle,
    marginTop: 2,
  },

  heartButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    minWidth: 48,
    minHeight: 44,
    justifyContent: 'flex-end',
  },

  heartCount: {
    fontSize: 14,
    fontWeight: '600',
  },

  empty: {
    alignItems: 'center',
    paddingVertical: spacing.xl,
    gap: 6,
  },

  emptyTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.textMuted,
  },

  emptyText: {
    fontSize: 14,
    color: colors.textSubtle,
    textAlign: 'center',
  },

  dayLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.primary,
    marginTop: spacing.md,
  },

  shotRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: spacing.md,
  },

  shotThumb: {
    width: 56,
    height: 96,
    borderRadius: 10,
    backgroundColor: colors.surfaceMuted,
  },

  shotButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 14,
    borderRadius: radius.md,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.primary,
  },

  shotText: {
    flex: 1,
    fontSize: 14,
    color: colors.textMuted,
  },

  inputFilled: {
    borderColor: colors.primary,
  },

  inputRow: {
    flexDirection: 'row',
    gap: 10,
  },

  inputHalf: {
    flex: 1,
  },

  memoryList: {
    gap: spacing.md,
  },

  // Add sheets
  sheetBackdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: colors.overlay,
  },

  sheet: {
    padding: spacing.lg,
    paddingBottom: 40,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    backgroundColor: colors.surface,
  },

  sheetHandle: {
    width: 42,
    height: 5,
    borderRadius: radius.full,
    backgroundColor: colors.border,
    alignSelf: 'center',
    marginBottom: spacing.md,
  },

  sheetTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.text,
    marginBottom: spacing.md,
  },

  label: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textMuted,
    marginBottom: 6,
  },

  input: {
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 14,
    color: colors.text,
    fontSize: 16,
    fontFamily: fonts.regular,
    marginBottom: spacing.md,
  },

  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: spacing.md,
  },

  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.border,
  },

  chipSelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },

  chipText: {
    fontSize: 14,
    color: colors.textMuted,
  },

  chipTextSelected: {
    fontWeight: '700',
    color: colors.textInverse,
  },

  saveButton: {
    marginTop: spacing.sm,
  },
}));
