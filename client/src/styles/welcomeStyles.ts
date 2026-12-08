import { StyleSheet } from 'react-native';

import { colors } from '@/theme/colors';
import { radius } from '@/theme/radius';
import { spacing } from '@/theme/spacing';

export const welcomeStyles = StyleSheet.create({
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
    backgroundColor: 'rgba(23, 15, 43, 0.82)',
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
});
