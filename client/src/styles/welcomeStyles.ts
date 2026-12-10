import { StyleSheet } from 'react-native';

import { colors, withAlpha } from '@/theme/colors';
import { themed } from '@/theme/scheme';
import { radius } from '@/theme/radius';
import { spacing } from '@/theme/spacing';

export const welcomeStyles = themed(() => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },

  // Leaves the artwork's logo and wordmark in view.
  spacer: {
    flex: 1,
  },

  panel: {
    marginHorizontal: spacing.md,
    marginBottom: spacing.xl,
    padding: spacing.lg,
    borderRadius: radius.xxl,
    backgroundColor: withAlpha(colors.background, 0.86),
  },

  title: {
    textAlign: 'center',
    marginBottom: spacing.sm,
  },

  subtitle: {
    textAlign: 'center',
    marginBottom: spacing.lg,
  },

  primaryButton: {
    marginBottom: spacing.xs,
  },
}));
