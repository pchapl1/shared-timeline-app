import { StyleSheet } from 'react-native';

import { brand, colors, withAlpha } from '@/theme/colors';
import { themed } from '@/theme/scheme';
import { spacing } from '@/theme/spacing';

export const timelineHeroStyles = themed(() => StyleSheet.create({
  card: {
    height: 300,
    borderRadius: 24,
    overflow: 'hidden',
    backgroundColor: colors.surfaceMuted,
    marginBottom: spacing.md,
  },

  image: {
    ...StyleSheet.absoluteFillObject,
  },

  shade: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 130,
    backgroundColor: withAlpha(brand.night, 0.62),
  },

  year: {
    position: 'absolute',
    top: 10,
    left: 16,
    fontSize: 72,
    lineHeight: 80,
    fontWeight: '700',
    letterSpacing: -3,
    color: withAlpha(brand.white, 0.92),
  },

  footer: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 16,
  },

  kicker: {
    fontSize: 12,
    fontWeight: '500',
    letterSpacing: 1,
    textTransform: 'uppercase',
    color: colors.primary,
  },

  title: {
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '700',
    color: colors.onImage,
    marginTop: 4,
  },
}));
