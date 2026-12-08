// Weather on a trip page (Phillip's pick, Dec 8): weeks out, what the dates
// are usually like; from 10 days out, the real day-by-day forecast; during
// the trip, the weather now; afterwards, how it was.

import { ScrollView, View } from 'react-native';
import { format, parseISO } from 'date-fns';

import { AppText } from '@/components/ui/AppText';
import { weatherStyles as styles } from '@/styles/weather/weatherStyles';
import type { PlanWeather, WeatherDay } from '@/types/weather';
import { useDegrees } from '@/utils/weather/units';

import { AppleWeatherMark, WeatherIcon } from './WeatherBits';

function Strip({ days }: { days: WeatherDay[] }) {
  const deg = useDegrees();
  const row = (
    <View style={styles.strip}>
      {days.map((d) => (
        <View
          key={d.date}
          style={[styles.stripDay, d.kind === 'typical' && styles.usual]}
          accessibilityLabel={`${format(parseISO(d.date), 'EEEE')}: ${d.label}, ${deg(d.hi)} high, ${deg(d.lo)} low${d.kind === 'typical' ? ', usual for the date' : ''}`}
        >
          <AppText style={styles.stripName}>{format(parseISO(d.date), days.length > 7 ? 'EEEEE d' : 'EEE')}</AppText>
          <WeatherIcon code={d.code} size={24} />
          <AppText style={styles.stripHi}>{deg(d.hi)}</AppText>
          <AppText style={styles.stripLo}>{deg(d.lo)}</AppText>
        </View>
      ))}
    </View>
  );
  if (days.length <= 6) return <View style={{ alignItems: 'center' }}>{row}</View>;
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -6 }}>
      {row}
    </ScrollView>
  );
}

export function TripWeatherCard({ weather, style }: { weather?: PlanWeather; style?: object }) {
  const deg = useDegrees();
  if (!weather?.available || !weather.days?.length) return null;

  const days = weather.days;
  const forecastDays = days.filter((d) => d.kind === 'forecast');
  const past = days.every((d) => d.kind === 'past');
  const t = weather.typical;
  const rainyText = t
    ? t.rainy_days === 0 ? 'usually dry' : `about ${t.rainy_days} rainy ${t.rainy_days === 1 ? 'day' : 'days'}`
    : '';

  return (
    <View style={[styles.card, style]}>
      <View style={styles.between}>
        <AppText style={styles.label}>{past ? 'HOW THE WEATHER WAS' : 'WEATHER'}</AppText>
        {weather.forecast_from ? (
          <AppText style={styles.meta}>Forecast from {format(parseISO(weather.forecast_from), 'MMM d')}</AppText>
        ) : null}
      </View>

      {weather.now ? (
        <View style={[styles.row, { marginTop: 10 }]}>
          <WeatherIcon code={weather.now.code} size={40} />
          <View>
            <AppText style={styles.big}>{deg(weather.now.temp)}</AppText>
            <AppText style={styles.body}>Now · {weather.now.label}</AppText>
          </View>
        </View>
      ) : null}

      {t && !forecastDays.length && !past ? (
        <View style={[styles.row, { marginTop: 10 }]}>
          <WeatherIcon code={t.code} size={36} />
          <View style={{ flex: 1 }}>
            <AppText style={styles.title}>
              Usually {deg(t.hi)} / {deg(t.lo)} in {t.period}
            </AppText>
            <AppText style={styles.body}>
              {t.label[0].toUpperCase() + t.label.slice(1)} · {rainyText}
            </AppText>
          </View>
        </View>
      ) : null}

      {forecastDays.length || past ? <Strip days={days} /> : null}

      {forecastDays.length && t ? (
        <AppText style={[styles.meta, { marginTop: 8 }]}>
          Faded days are what those dates are usually like. They fill in 10 days out.
        </AppText>
      ) : null}

      <AppleWeatherMark url={weather.attribution_url} />
    </View>
  );
}
