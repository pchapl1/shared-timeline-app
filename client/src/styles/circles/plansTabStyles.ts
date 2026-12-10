import { StyleSheet } from 'react-native';

import { colors } from '@/theme/colors';
import { themed } from '@/theme/scheme';
import { cardSurface } from '@/theme/surfaces';
import { radius } from '@/theme/radius';
import { spacing } from '@/theme/spacing';

export const plansTabStyles = themed(() => StyleSheet.create({
  container: {
    paddingHorizontal: 20,
    paddingTop: spacing.md,
    paddingBottom: 190,
  },

  segments: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: 14,
    padding: 4,
    marginBottom: spacing.md,
  },

  segment: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 9,
    borderRadius: 10,
  },

  segmentActive: {
    backgroundColor: colors.surfaceMuted,
  },

  segmentText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textSubtle,
  },

  segmentTextActive: {
    color: colors.text,
  },

  actions: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: spacing.sm,
  },

  action: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 13,
    borderRadius: radius.lg,
    ...cardSurface,
  },

  actionText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
  },

  viewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginTop: spacing.xs,
    marginBottom: spacing.md,
  },

  viewToggle: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 3,
  },

  viewOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 9,
  },

  viewOptionOn: {
    backgroundColor: colors.surfaceMuted,
  },

  viewOptionText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textMuted,
  },

  viewOptionTextOn: {
    color: colors.text,
  },

  plannerLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 7,
  },

  plannerLinkText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.primary,
  },

  section: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textSubtle,
    marginTop: spacing.lg,
  },

  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },

  icon: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },

  cover: {
    width: 48,
    height: 48,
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

  badge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.full,
  },

  badgeTrip: {
    backgroundColor: colors.accentTint,
  },

  badgeGathering: {
    backgroundColor: colors.warningTint,
  },

  badgeText: {
    fontSize: 11,
    fontWeight: '700',
  },

  empty: {
    alignItems: 'center',
    gap: 6,
    paddingVertical: spacing.xl,
  },
}));
