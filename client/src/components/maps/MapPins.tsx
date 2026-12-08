// The other pin styles: dots coloured by circle, a glow, and plan pins.

import { Text, View } from 'react-native';
import Svg, { Circle, Defs, RadialGradient, Stop } from 'react-native-svg';
import { CalendarDays, Heart } from 'lucide-react-native';

import { mapExtrasStyles as styles } from '@/styles/maps/mapExtrasStyles';
import { colors } from '@/theme/colors';

const CIRCLE_COLORS = [colors.primary, colors.accent, colors.warning, colors.success, '#3D6BD6', colors.sunset[0]];
export const circleColor = (circleId: number, order: number[]) => {
  const i = order.indexOf(circleId);
  return CIRCLE_COLORS[(i < 0 ? circleId : i) % CIRCLE_COLORS.length];
};

export function DotPin({ color, count = 1 }: { color: string; count?: number }) {
  const size = count > 1 ? Math.min(34, 18 + count * 2) : 16;
  return (
    <View
      style={[
        styles.dot,
        {
          width: size, height: size, borderRadius: size / 2, backgroundColor: color,
          shadowColor: color, shadowOpacity: 0.9, shadowRadius: 6, shadowOffset: { width: 0, height: 0 },
        },
      ]}
    >
      {count > 1 ? <Text style={styles.dotCount}>{count}</Text> : null}
    </View>
  );
}

export function GlowPin({ count = 1, id }: { count?: number; id: string }) {
  const size = Math.min(150, 60 + count * 10);
  return (
    <Svg width={size} height={size}>
      <Defs>
        <RadialGradient id={`glow-${id}`} cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor={colors.primary} stopOpacity={0.95} />
          <Stop offset="0.45" stopColor={colors.accent} stopOpacity={0.45} />
          <Stop offset="1" stopColor={colors.accent} stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Circle cx={size / 2} cy={size / 2} r={size / 2} fill={`url(#glow-${id})`} />
    </Svg>
  );
}

export function PlanPin({ selected }: { selected?: boolean }) {
  return (
    <View style={[styles.planPin, selected && { transform: [{ scale: 1.12 }] }]}>
      <CalendarDays size={19} color={colors.primary} />
    </View>
  );
}

// A place on a Someday list: a dashed pink ring with a heart.
export function WantPin() {
  return (
    <View style={styles.wantPin}>
      <Heart size={17} color={colors.accent} fill={colors.accent} />
    </View>
  );
}
