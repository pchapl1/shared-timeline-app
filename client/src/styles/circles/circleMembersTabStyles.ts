import { StyleSheet } from 'react-native';

import { colors } from '@/theme/colors';
import { themed } from '@/theme/scheme';
import { spacing } from '@/theme/spacing';

export const circleMembersTabStyles = themed(() => StyleSheet.create({
  container: {
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
    paddingBottom: spacing.xl,
  },

  title: {
    marginBottom: spacing.sm,
  },

  emptyText: {
    paddingTop: spacing.md,
  },

  inviteButton: {
    marginTop: spacing.lg,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    },
}));