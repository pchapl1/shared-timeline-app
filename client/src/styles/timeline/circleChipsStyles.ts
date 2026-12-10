import { StyleSheet } from 'react-native';

import { colors } from '@/theme/colors';
import { themed } from '@/theme/scheme';
import { radius } from '@/theme/radius';
import { spacing } from '@/theme/spacing';

export const circleChipsStyles = themed(() => StyleSheet.create({
  row: {
    flexGrow: 0,
    flexShrink: 0,
    height: 40,
    marginBottom: spacing.md,
  },

  content: {
    gap: 8,
    alignItems: 'center',
  },

  chip: {
    minHeight: 36,
    paddingVertical: 8,
    justifyContent: 'center',
    paddingHorizontal: 14,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.border,
  },

  selectedChip: {
    backgroundColor: colors.text,
    borderColor: colors.text,
  },

  label: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '500',
    color: colors.textMuted,
  },

  selectedLabel: {
    fontWeight: '700',
    color: colors.background,
  },
}));
