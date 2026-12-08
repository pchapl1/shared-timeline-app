import { StyleSheet } from 'react-native';

import { colors } from '@/theme/colors';
import { themed } from '@/theme/scheme';
import { spacing } from '@/theme/spacing';

export const timelineMonthSectionStyles = themed(() => StyleSheet.create({
  monthSection: {
    marginBottom: spacing.xl,
  },

  monthLabel: {
    marginBottom: 24,
    color: colors.text,
  },
}));