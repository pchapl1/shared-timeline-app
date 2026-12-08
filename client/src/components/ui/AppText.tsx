import { StyleSheet, Text, TextProps, TextStyle } from 'react-native';

import { colors } from '@/theme/colors';
import { fonts, typography } from '@/theme/typography';

type Variant =
  | 'hero'
  | 'h1'
  | 'h2'
  | 'h3'
  | 'body'
  | 'bodyStrong'
  | 'bodySmall'
  | 'caption';

type Props = TextProps & {
  variant?: Variant;
  color?: string;
};

// Picks the Outfit file that matches a weight, so a style that only
// sets fontWeight still gets the app's font.
export function fontForWeight(weight: TextStyle['fontWeight']) {
  const value = Number(weight ?? 400);

  if (value >= 700 || weight === 'bold') return fonts.bold;
  if (value >= 600) return fonts.semibold;
  if (value >= 500) return fonts.medium;
  return fonts.regular;
}

export function AppText({
  variant = 'body',
  color = colors.text,
  style,
  children,
  ...props
}: Props) {
  const flat = StyleSheet.flatten([
    typography[variant] as TextStyle,
    { color },
    style,
  ]);

  // A style's own font wins when it doesn't also set a weight
  // (e.g. { fontFamily: fonts.bold }); otherwise pick the font for the weight.
  const own = StyleSheet.flatten(style) as TextStyle | undefined;
  const fontFamily =
    own?.fontFamily && own.fontWeight == null ? own.fontFamily : fontForWeight(flat.fontWeight);

  // A style that makes the text bigger than its variant but keeps the
  // variant's line height clips the tops of letters and emoji on iOS.
  const size = flat.fontSize ?? 16;
  const lineHeight =
    flat.lineHeight && flat.lineHeight >= size * 1.15 ? flat.lineHeight : Math.round(size * 1.25);

  return (
    <Text
      {...props}
      style={[flat, { lineHeight, fontFamily }]}
    >
      {children}
    </Text>
  );
}
