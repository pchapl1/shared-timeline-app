// Timelines brand: a sunset over night-violet hills, with a glowing path.
//
// Two palettes with the same keys: dark (the default) and light.
// Screens read `colors` at render time, and style files are wrapped in
// `themed()` (see ./scheme), so switching palettes restyles the whole app.
// Never type a hex code in a screen: add a token here instead.

// Brand colours that look the same in dark and light mode
// (gradients, category tints, scrims over photos).
export const brand = {
  night: '#170F2B',
  deepNight: '#0A0514',
  violet: '#5F3AA0',
  magenta: '#C24C89',
  coral: '#E7535D',
  orange: '#FD6D2D',
  gold: '#FDA81E',
  pink: '#E2537A',
  path: '#FF8A3D',
  blue: '#3D6BD6',
  green: '#3DD68C',
  teal: '#2E8F6A',
  ochre: '#B5651D',
  lilac: '#9E8BB6',
  white: '#FFFFFF',
};

// The brand's sunset, top to bottom: violet, magenta, coral, orange, gold.
export const sunset = [brand.violet, brand.magenta, brand.coral, brand.orange, brand.gold];

// The three-stop sunset used on trip covers and headers.
export const sunsetGradient = [
  { offset: 0, color: brand.violet },
  { offset: 0.6, color: brand.magenta },
  { offset: 1, color: brand.orange },
];

// Colours for people and circles (faces, pins, badges), in order.
export const personTints = [brand.path, brand.pink, brand.blue, brand.green, brand.violet, brand.gold];

// '#RRGGBB' + 0..1 → 'rgba(r,g,b,a)'.
export function withAlpha(hex: string, alpha: number): string {
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}

export const darkColors = {
  background: '#170F2B',
  surface: '#231939',
  surfaceMuted: '#2F2249',
  sunset,

  text: '#FFF6EE',
  textMuted: '#CDBBDD',
  textSubtle: '#9E8BB6',
  // Text and icons that sit on the orange main color and the sunset buttons.
  textInverse: '#FFFFFF',
  // Text and icons that sit on photos or dark overlays.
  onImage: '#FFFFFF',

  primary: '#FF8A3D',
  primaryLight: '#FDDD65',
  primarySoft: '#3B2240',
  primaryTint: withAlpha('#FF8A3D', 0.12),
  accent: '#E2537A',
  accentTint: withAlpha('#E2537A', 0.18),

  border: '#3A2C57',
  // Card edges and shadow ("lifted" cards).
  cardEdge: '#3F2F5F',
  cardShadowOpacity: 0.35,

  success: '#3DD68C',
  warning: '#FDA81E',
  warningTint: withAlpha('#FDA81E', 0.18),
  caution: '#3A2A1A',
  danger: '#FF6B6B',
  dangerSoft: '#3D1B2C',

  // Weather: rain, and the sun in weather icons.
  rain: '#7FB2FF',
  rainTint: withAlpha('#7FB2FF', 0.12),
  rainEdge: withAlpha('#7FB2FF', 0.4),
  sun: '#FDA81E',

  overlay: 'rgba(23, 15, 43, 0.6)',
  modalOverlay: 'rgba(10, 6, 20, 0.88)',
  modalButton: 'rgba(23, 15, 43, 0.8)',
  glass: 'rgba(40, 28, 64, 0.94)',

  shadow: '#000000',
};

export type ThemeColors = typeof darkColors;

// Light mode: warm cream, the morning side of the sunset (Claude's pick,
// waiting on Phillip's colour picker).
export const lightColors: ThemeColors = {
  background: '#FFF6EE',
  surface: '#FFFFFF',
  surfaceMuted: '#F6E6DA',
  sunset,

  text: '#2A1650',
  textMuted: '#5E4D7A',
  textSubtle: '#8C7BA6',
  textInverse: '#FFFFFF',
  onImage: '#FFFFFF',

  primary: '#F2741F',
  primaryLight: '#FFB85C',
  primarySoft: '#FFE4D1',
  primaryTint: withAlpha('#F2741F', 0.12),
  accent: '#D63F6A',
  accentTint: withAlpha('#D63F6A', 0.14),

  border: '#EBDCCF',
  cardEdge: '#F0E2D6',
  cardShadowOpacity: 0.08,

  success: '#1FA866',
  warning: '#D98A00',
  warningTint: withAlpha('#D98A00', 0.14),
  caution: '#FBEBD3',
  danger: '#E04848',
  dangerSoft: '#FCE1E1',

  rain: '#2F6FD6',
  rainTint: withAlpha('#2F6FD6', 0.08),
  rainEdge: withAlpha('#2F6FD6', 0.3),
  sun: '#E8940A',

  overlay: 'rgba(42, 22, 80, 0.35)',
  modalOverlay: 'rgba(10, 6, 20, 0.88)',
  modalButton: 'rgba(23, 15, 43, 0.8)',
  glass: 'rgba(255, 255, 255, 0.94)',

  shadow: '#3B1F5C',
};

// "Follow the sun" (the default look, Phillip's pick Dec 8): four looks
// through the day. Scheme: Timelines sunset (Claude's pick; Phillip is
// choosing between five schemes, so these values may change).
export const sunPalettes: Record<'morning' | 'day' | 'evening' | 'night', ThemeColors> = {
  morning: {
    ...lightColors,
    background: '#FFF1E6',
    surfaceMuted: '#FBE3D3',
    border: '#F0DCCB',
    cardEdge: '#F3E0D2',
  },
  day: {
    ...lightColors,
    background: '#FFF9F4',
    border: '#EFE3D8',
    cardEdge: '#F2E7DD',
  },
  evening: {
    ...darkColors,
    background: '#2A1846',
    surface: '#382558',
    surfaceMuted: '#45306A',
    border: '#4A3670',
    cardEdge: '#513C78',
    primarySoft: '#4A2A50',
    caution: '#45302A',
    dangerSoft: '#4A2236',
  },
  night: {
    ...darkColors,
    background: '#0F0A1E',
    surface: '#1C1430',
    surfaceMuted: '#281D42',
    border: '#33264D',
    cardEdge: '#382A55',
  },
};

// The live palette. Its values are swapped in place when the scheme changes,
// so always read it at render time (or inside a `themed()` style factory).
export const colors: ThemeColors = { ...darkColors };
