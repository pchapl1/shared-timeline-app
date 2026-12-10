import { StyleSheet } from 'react-native';

import { colors } from '@/theme/colors';
import { themed } from '@/theme/scheme';
import { radius } from '@/theme/radius';
import { spacing } from '@/theme/spacing';

export const timelineHeaderStyles = themed(() => StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },

  symbol: {
    width: 34,
    height: 34,
    marginRight: spacing.sm,
  },

  title: {
    color: colors.text,
    flex: 1,
  },

  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },

  headerIconButton: {
    width: 36,
    height: 36,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
  },
}));