import type { TextStyle } from 'react-native';

type TypographyToken = Pick<
  TextStyle,
  'fontSize' | 'fontWeight' | 'lineHeight' | 'letterSpacing' | 'fontFamily'
>;

// Nunito: rounded and friendly, close to the Timelines wordmark.
export const fonts = {
  regular: 'Nunito_400Regular',
  medium: 'Nunito_500Medium',
  semibold: 'Nunito_600SemiBold',
  bold: 'Nunito_800ExtraBold',
};

export const typography = {
  hero: {
    fontSize: 36,
    lineHeight: 42,
    fontWeight: '800',
    fontFamily: fonts.bold,
    letterSpacing: -0.8,
  },

  h1: {
    fontSize: 30,
    lineHeight: 36,
    fontWeight: '800',
    fontFamily: fonts.bold,
    letterSpacing: -0.5,
  },

  h2: {
    fontSize: 24,
    lineHeight: 30,
    fontWeight: '800',
    fontFamily: fonts.bold,
    letterSpacing: -0.3,
  },

  h3: {
    fontSize: 20,
    lineHeight: 26,
    fontWeight: '700',
    fontFamily: fonts.bold,
  },

  body: {
    fontSize: 16,
    lineHeight: 24,
    fontWeight: '400',
    fontFamily: fonts.regular,
  },

  bodyStrong: {
    fontSize: 16,
    lineHeight: 24,
    fontWeight: '700',
    fontFamily: fonts.bold,
  },

  bodySmall: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '400',
    fontFamily: fonts.regular,
  },

  caption: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '600',
    fontFamily: fonts.semibold,
    letterSpacing: 0.2,
  },
} satisfies Record<string, TypographyToken>;