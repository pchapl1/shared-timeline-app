// The weather a memory had, filled in from its date and place (Phillip's
// pick, Dec 8). Memories without a place, or from before Aug 2021, show none.

import { Linking, Pressable, Text, View } from 'react-native';

import { useMemoryWeather } from '@/hooks/weather/useWeather';
import { weatherStyles as styles } from '@/styles/weather/weatherStyles';
import { useDegrees } from '@/utils/weather/units';

import { APPLE_ATTRIBUTION, WeatherChip } from './WeatherBits';

export function MemoryWeatherChip({ memoryId, style }: { memoryId: number; style?: object }) {
  const deg = useDegrees();
  const { data } = useMemoryWeather(memoryId);
  const w = data?.weather;
  if (!w) return null;
  return (
    <View style={[styles.row, { gap: 10 }, style]}>
      <WeatherChip code={w.code} text={`${deg(w.hi)} · ${w.label}`} />
      <Pressable
        accessibilityRole="link"
        accessibilityLabel="Apple Weather data sources"
        hitSlop={8}
        onPress={() => Linking.openURL(data?.attribution_url || APPLE_ATTRIBUTION)}
      >
        <Text style={styles.markText}>{''} Weather</Text>
      </Pressable>
    </View>
  );
}
