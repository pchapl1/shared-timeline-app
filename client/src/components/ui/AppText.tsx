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

// Picks the Space Grotesk file that matches a weight, so a style that only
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

  return (
    <Text
      {...props}
      style={[flat, { fontFamily: fontForWeight(flat.fontWeight) }]}
    >
      {children}
    </Text>
  );
}
