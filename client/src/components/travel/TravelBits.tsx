import { Pressable, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { Check } from 'lucide-react-native';

import { AppText } from '@/components/ui/AppText';
import { visaStyles as styles } from '@/styles/travel/visaStyles';
import { colors } from '@/theme/colors';
import { themed } from '@/theme/scheme';
import { countryColor } from '@/utils/travel/countries';
import type { VisaStatus } from '@/types/travel';

export function DaysRing({
  used, limit = 90, size = 150, caption = 'of 90 used',
}: { used: number; limit?: number; size?: number; caption?: string }) {
  const r = size / 2 - 12;
  const c = 2 * Math.PI * r;
  const f = Math.min(1, used / limit);
  const left = limit - used;
  const color = left <= 0 ? colors.danger : left <= 14 ? colors.warning : colors.primary;
  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={colors.surfaceMuted} strokeWidth={12} fill="none" />
        <Circle
          cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth={12} fill="none"
          strokeLinecap="round" strokeDasharray={`${c * f} ${c}`}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </Svg>
      <View style={styles.ringCenter}>
        <AppText style={[styles.ringNumber, { fontSize: Math.round(size * 0.26) }]}>{used}</AppText>
        <AppText style={styles.ringCaption}>{caption}</AppText>
      </View>
    </View>
  );
}

export function CountryBadge({ code, size = 36 }: { code: string; size?: number }) {
  return (
    <View
      style={[
        styles.badge,
        { width: size, height: size, borderRadius: size / 2, backgroundColor: countryColor(code) },
      ]}
    >
      <AppText style={[styles.badgeText, { fontSize: Math.round(size * 0.36) }]}>{code}</AppText>
    </View>
  );
}

export function Tick({ on, onPress }: { on: boolean; onPress?: () => void }) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: on }}
      onPress={onPress}
      hitSlop={8}
      style={[styles.check, on ? styles.checkOn : styles.checkOff]}
    >
      {on ? <Check size={16} strokeWidth={2.6} color={colors.textInverse} /> : null}
    </Pressable>
  );
}

export function Pill({ text, color }: { text: string; color: string }) {
  return (
    <View style={[styles.pill, { backgroundColor: `${color}33` }]}>
      <AppText style={[styles.pillText, { color }]}>{text}</AppText>
    </View>
  );
}

export function Bar({ used, limit, color = colors.primary }: { used: number; limit: number; color?: string }) {
  return (
    <View style={styles.barTrack}>
      <View style={[styles.barFill, { width: `${Math.min(100, (used / limit) * 100)}%`, backgroundColor: color }]} />
    </View>
  );
}

export const STATUS_TEXT: Record<VisaStatus, { short: string; long: (days: number | null) => string; color: string }> = themed(() => ({
  home: { short: 'Home', long: () => 'Your own country', color: colors.success },
  visa_free: {
    short: 'No visa',
    long: (d) => (d ? `Visa-free · up to ${d} days` : 'Visa-free · no day limit listed'),
    color: colors.success,
  },
  visa_on_arrival: {
    short: 'On arrival',
    long: (d) => `Visa on arrival${d ? ` · up to ${d} days` : ''}`,
    color: colors.success,
  },
  eta: {
    short: 'Apply',
    long: (d) => `Travel authorisation needed before you fly${d ? ` · up to ${d} days` : ''}`,
    color: colors.primary,
  },
  e_visa: { short: 'Apply', long: (d) => `e-Visa needed${d ? ` · up to ${d} days` : ''}`, color: colors.primary },
  visa_required: { short: 'Visa', long: () => 'Visa needed from an embassy or consulate', color: colors.danger },
  no_admission: { short: 'No entry', long: () => 'Entry not allowed on this passport right now', color: colors.danger },
  unknown: { short: '?', long: () => 'No rule found. Check the official site.', color: colors.textSubtle },
}));
