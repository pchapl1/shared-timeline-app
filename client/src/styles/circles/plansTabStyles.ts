import { StyleSheet } from 'react-native';

import { colors } from '@/theme/colors';
import { radius } from '@/theme/radius';
import { spacing } from '@/theme/spacing';

export const plansTabStyles = StyleSheet.create({
  container: {
    paddingHorizontal: 20,
    paddingTop: spacing.md,
    paddingBottom: 190,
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
    backgroundColor: colors.surface,
  },

  actionText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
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
    backgroundColor: 'rgba(226, 83, 122, 0.18)',
  },

  badgeGathering: {
    backgroundColor: 'rgba(253, 168, 30, 0.18)',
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
});
