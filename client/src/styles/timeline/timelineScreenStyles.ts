import { StyleSheet } from 'react-native';

import { colors } from '@/theme/colors';
import { themed } from '@/theme/scheme';
import { cardSurface } from '@/theme/surfaces';
import { radius } from '@/theme/radius';
import { shadows } from '@/theme/shadows';
import { spacing } from '@/theme/spacing';

export const timelineScreenStyles = themed(() => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xxl,
  },

  subtitle: {
    marginTop: spacing.xs,
  },

  listContent: {
    paddingTop: spacing.sm,
    paddingBottom: 190,
  },

  emptyCard: {
    borderRadius: radius.lg,
    ...cardSurface,
    padding: spacing.lg,
  },
}));