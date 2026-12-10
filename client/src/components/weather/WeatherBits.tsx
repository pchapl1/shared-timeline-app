// Small weather pieces shared by every weather card.

import { Linking, Pressable, Text, View } from 'react-native';
import {
  Cloud,
  CloudFog,
  CloudLightning,
  CloudRain,
  CloudSnow,
  CloudMoon,
  CloudSun,
  Moon,
  Sun,
  Wind,
} from 'lucide-react-native';

import { AppText } from '@/components/ui/AppText';
import { weatherStyles as styles } from '@/styles/weather/weatherStyles';
import { colors } from '@/theme/colors';
import type { WeatherCode } from '@/types/weather';

const ICONS = {
  sun: Sun, part: CloudSun, cloud: Cloud, fog: CloudFog, wind: Wind,
  storm: CloudLightning, snow: CloudSnow, rain: CloudRain,
};

export function WeatherIcon({ code, size = 22, night = false }: { code?: WeatherCode; size?: number; night?: boolean }) {
  const Icon =
    night && code === 'sun' ? Moon : night && code === 'part' ? CloudMoon : ICONS[code ?? 'cloud'] ?? Cloud;
  const color =
    night && (code === 'sun' || code === 'part') ? colors.textMuted
    : code === 'sun' || code === 'part' ? colors.sun
      : code === 'rain' || code === 'storm' ? colors.rain
        : colors.textMuted;
  return <Icon size={size} strokeWidth={1.6} color={color} />;
}

export const APPLE_ATTRIBUTION = 'https://developer.apple.com/weatherkit/data-source-attribution/';

// Apple requires its Weather mark and a link to its data sources wherever
// its weather shows. The Apple logo is in the iPhone's system font.
export function AppleWeatherMark({ url, style }: { url?: string; style?: object }) {
  return (
    <View style={[styles.mark, style]}>
      <Text style={styles.markText}>{''} Weather</Text>
      <Pressable accessibilityRole="link" hitSlop={8} onPress={() => Linking.openURL(url || APPLE_ATTRIBUTION)}>
        <AppText style={styles.markText}>Data sources</AppText>
      </Pressable>
    </View>
  );
}

export function WeatherChip({ code, text }: { code?: WeatherCode; text: string }) {
  return (
    <View style={styles.chip}>
      <WeatherIcon code={code} size={15} />
      <AppText style={styles.chipText}>{text}</AppText>
    </View>
  );
}
