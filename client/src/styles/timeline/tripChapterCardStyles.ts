import { StyleSheet } from 'react-native';

import { colors } from '@/theme/colors';
import { themed } from '@/theme/scheme';
import { spacing } from '@/theme/spacing';

export const tripChapterCardStyles = themed(() => StyleSheet.create({
  card: {
    height: 230,
    borderRadius: 22,
    overflow: 'hidden',
    backgroundColor: colors.surfaceMuted,
    marginBottom: spacing.lg,
  },

  fill: {
    ...StyleSheet.absoluteFillObject,
  },

  footer: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 14,
  },

  kicker: {
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    color: colors.primaryLight,
  },

  title: {
    fontSize: 28,
    lineHeight: 32,
    fontWeight: '700',
    color: colors.onImage,
    marginTop: 2,
  },

  details: {
    fontSize: 14,
    color: colors.onImage,
    opacity: 0.88,
    marginTop: 2,
  },
}));
