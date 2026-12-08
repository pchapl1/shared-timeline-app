import { StyleSheet } from 'react-native';

import { colors } from '@/theme/colors';
import { themed } from '@/theme/scheme';
import { cardSurface } from '@/theme/surfaces';
import { radius } from '@/theme/radius';
import { spacing } from '@/theme/spacing';

export const locationSearchStyles = themed(() => StyleSheet.create({
  suggestionsContainer: {
    marginTop: spacing.sm,
    ...cardSurface,
    borderRadius: radius.lg,
    overflow: 'hidden',
  },

  suggestion: {
    padding: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },

  suggestionText: {
    color: colors.text,
    fontSize: 16,
    lineHeight: 22,
  },

  helperText: {
    color: colors.textMuted,
    fontSize: 13,
    marginTop: spacing.sm,
    lineHeight: 18,
  },
}));