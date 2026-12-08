import { StyleSheet } from 'react-native';

import { colors, withAlpha } from '@/theme/colors';
import { themed } from '@/theme/scheme';
import { radius } from '@/theme/radius';
import { shadows } from '@/theme/shadows';
import { spacing } from '@/theme/spacing';

export const mapFilterPanelStyles = themed(() => StyleSheet.create({
  container: {
    position: 'absolute',
    top: 328,
    right: spacing.md,
    width: 132,
    zIndex: 30,

    backgroundColor: colors.glass,
    borderRadius: radius.xl,

    borderWidth: 1,
    borderColor: colors.border,

    padding: spacing.xs,

    ...shadows.md,
  },

  option: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radius.lg,
  },

  selectedOption: {
    backgroundColor: withAlpha(colors.primary, 0.1),
  },
}));