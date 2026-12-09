import { StyleSheet } from 'react-native';

import { brand, colors, withAlpha } from '@/theme/colors';
import { themed } from '@/theme/scheme';
import { radius } from '@/theme/radius';
import { spacing } from '@/theme/spacing';
import { fonts, typography } from '@/theme/typography';

// Shared by the login and Create account screens (see AuthShell).
export const authStyles = themed(() => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.surface,
  },

  scroll: {
    flexGrow: 1,
  },

  hero: {
    overflow: 'hidden',
    backgroundColor: brand.night,
  },

  heroImage: {
    ...StyleSheet.absoluteFillObject,
  },

  // Darkens the top a touch so the status bar and wordmark read on the sky.
  heroShade: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: withAlpha(brand.night, 0.18),
  },

  brand: {
    alignItems: 'center',
  },

  wordmark: {
    fontFamily: fonts.bold,
    fontSize: 44,
    lineHeight: 52,
    letterSpacing: -1,
    color: colors.onImage,
    textShadowColor: withAlpha(brand.deepNight, 0.35),
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 12,
  },

  tagline: {
    ...typography.body,
    color: colors.onImage,
    opacity: 0.92,
    textShadowColor: withAlpha(brand.deepNight, 0.35),
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 8,
  },

  // Rises over the bottom of the art.
  sheet: {
    flexGrow: 1,
    marginTop: -radius.xl,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
  },

  title: {
    ...typography.h2,
    color: colors.text,
    marginBottom: spacing.md,
  },

  field: {
    marginBottom: spacing.md,
  },

  label: {
    ...typography.caption,
    color: colors.textMuted,
    marginBottom: spacing.xs,
  },

  inputRow: {
    justifyContent: 'center',
  },

  input: {
    height: 52,
    borderRadius: radius.lg,
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    color: colors.text,
    fontFamily: fonts.regular,
    fontSize: 16,
  },

  eye: {
    position: 'absolute',
    right: spacing.md,
  },

  button: {
    overflow: 'hidden',
    height: 56,
    borderRadius: radius.full,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.sm,
  },

  buttonText: {
    ...typography.bodyStrong,
    color: colors.textInverse,
  },

  message: {
    ...typography.bodySmall,
    color: colors.danger,
    textAlign: 'center',
    marginTop: spacing.md,
  },

  switchButton: {
    marginTop: spacing.lg,
    alignItems: 'center',
    paddingVertical: spacing.xs,
  },

  switchText: {
    ...typography.bodySmall,
    color: colors.textMuted,
  },

  switchTextStrong: {
    fontFamily: fonts.bold,
    color: colors.primary,
  },
}));
