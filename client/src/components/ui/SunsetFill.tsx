// The brand's sunset gradient behind a main button (Phillip's pick, Dec 8:
// "gradient on main buttons"). Put it as the first child of a button whose
// style has overflow: 'hidden'; it fills the button behind the label.

import { StyleSheet } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { colors } from '@/theme/colors';

let nextId = 0;

export function SunsetFill() {
  const id = `sunsetFill${(nextId += 1)}`;
  return (
    <Svg style={StyleSheet.absoluteFill} preserveAspectRatio="none" viewBox="0 0 100 100" pointerEvents="none">
      <Defs>
        <LinearGradient id={id} x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor={colors.accent} />
          <Stop offset="1" stopColor={colors.primary} />
        </LinearGradient>
      </Defs>
      <Rect width="100" height="100" fill={`url(#${id})`} />
    </Svg>
  );
}
