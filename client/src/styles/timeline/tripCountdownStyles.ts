import { StyleSheet } from 'react-native';

import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';

export const tripCountdownStyles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 18,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.lg,
  },

  text: {
    flex: 1,
    marginRight: spacing.md,
  },

  kicker: {
    fontSize: 12,
    fontWeight: '500',
    letterSpacing: 1,
    textTransform: 'uppercase',
    color: colors.textSubtle,
  },

  title: {
    fontSize: 17,
    fontWeight: '700',
    marginTop: 3,
  },

  days: {
    fontSize: 32,
    fontWeight: '700',
    color: colors.primary,
  },

  daysLabel: {
    fontSize: 13,
    fontWeight: '500',
    color: colors.textSubtle,
  },
});
