import { StyleSheet } from 'react-native';

import { colors } from '@/theme/colors';
import { themed } from '@/theme/scheme';
import { cardSurface } from '@/theme/surfaces';
import { radius } from '@/theme/radius';
import { shadows } from '@/theme/shadows';
import { spacing } from '@/theme/spacing';

export const mapSearchOverlayStyles = themed(() => StyleSheet.create({
  container: {
    position: 'absolute',
    top: spacing.xxl,
    left: spacing.md,
    right: 78,
    zIndex: 30,
    gap: spacing.sm,
  },

  searchCard: {
    minHeight: 48,
    borderRadius: radius.xl,
    ...cardSurface,
    paddingHorizontal: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },

  input: {
    flex: 1,
    color: colors.text,
    fontSize: 15,
    paddingVertical: spacing.sm,
  },

  resultsCard: {
    borderRadius: radius.xl,
    ...cardSurface,
    overflow: 'hidden',
  },

  resultRow: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },

  resultTextBlock: {
    gap: 2,
  },

  emptyResult: {
    padding: spacing.md,
  },
}));