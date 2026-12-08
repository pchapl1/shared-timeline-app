import { StyleSheet } from 'react-native';

import { colors, withAlpha } from '@/theme/colors';
import { themed } from '@/theme/scheme';
import { radius } from '@/theme/radius';
import { shadows } from '@/theme/shadows';
import { spacing } from '@/theme/spacing';

export const mapFloatingControlsStyles = themed(() => StyleSheet.create({
  container: {
    position: 'absolute',
    top: spacing.xxl,
    right: spacing.md,
    zIndex: 10,
    gap: 10,
  },

  zoomGroup: {
    overflow: 'hidden',
    borderRadius: radius.full,
    backgroundColor: colors.glass,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.sm,
  },

  iconButton: {
    width: 48,
    height: 48,
    borderRadius: radius.full,
    backgroundColor: colors.glass,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.sm,
  },

  zoomButton: {
    width: 48,
    height: 46,
    backgroundColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },

  zoomDivider: {
    height: 1,
    marginHorizontal: 13,
    backgroundColor: withAlpha(colors.text, 0.1),
  },
}));