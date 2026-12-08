// "Weather you lived through" on Your year: hottest and coldest days from
// your memories, rainy trip days, and your sunniest trip.

import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { format, parseISO } from 'date-fns';

import { AppText } from '@/components/ui/AppText';
import { useYearWeather } from '@/hooks/weather/useWeather';
import { weatherStyles as styles } from '@/styles/weather/weatherStyles';
import { useDegrees } from '@/utils/weather/units';

import { Snowflake, ThermometerSun } from 'lucide-react-native';

import { colors } from '@/theme/colors';

import { AppleWeatherMark, WeatherIcon } from './WeatherBits';

function openMemory(circle: number, memory: number) {
  router.push({
    pathname: '/circles/[id]/memories/[memoryId]',
    params: { id: String(circle), memoryId: String(memory) },
  });
}

export function YearWeather({ year, style }: { year: number; style?: object }) {
  const deg = useDegrees();
  const { data } = useYearWeather(year);
  if (!data?.available || (!data.hottest && !data.trip_days)) return null;
  const { hottest, coldest, sunniest_trip: sunny } = data;
  const tiles = [
    hottest && {
      key: 'hot', icon: <ThermometerSun size={26} strokeWidth={1.6} color={colors.sun} />, big: deg(hottest.temp),
      text: `Hottest day · ${hottest.place}, ${format(parseISO(hottest.date), 'MMM d')}`,
      onPress: () => openMemory(hottest.circle, hottest.memory),
    },
    coldest && coldest.memory !== hottest?.memory && {
      key: 'cold', icon: <Snowflake size={26} strokeWidth={1.6} color={colors.rain} />, big: deg(coldest.temp),
      text: `Coldest · ${coldest.place}, ${format(parseISO(coldest.date), 'MMM d')}`,
      onPress: () => openMemory(coldest.circle, coldest.memory),
    },
    data.trip_days ? {
      key: 'rain', icon: <WeatherIcon code="rain" size={26} />,
      big: `${data.rainy_days} rainy ${data.rainy_days === 1 ? 'day' : 'days'}`,
      text: `on ${data.trip_days} trip ${data.trip_days === 1 ? 'day' : 'days'}`,
    } : null,
    sunny && {
      key: 'sunny', icon: <WeatherIcon code="sun" size={26} />, big: 'Sunniest trip',
      text: `${sunny.name}, ${sunny.sunny} of ${sunny.days} days`,
    },
  ].filter(Boolean) as { key: string; icon: React.ReactNode; big: string; text: string; onPress?: () => void }[];

  return (
    <View style={style}>
      <AppText style={styles.label}>WEATHER YOU LIVED THROUGH</AppText>
      <View style={styles.tiles}>
        {tiles.map((t) => (
          <Pressable key={t.key} disabled={!t.onPress} onPress={t.onPress} style={styles.tile}>
            {t.icon}
            <AppText style={styles.tileBig}>{t.big}</AppText>
            <AppText style={styles.meta}>{t.text}</AppText>
          </Pressable>
        ))}
      </View>
      <AppleWeatherMark url={data.attribution_url} />
    </View>
  );
}
