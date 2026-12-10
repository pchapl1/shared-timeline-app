// Weather on a trip page (Phillip's pick, Dec 8): weeks out, what the dates
// are usually like; from 10 days out, the real day-by-day forecast; during
// the trip, the weather now; afterwards, how it was.

import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { format, parseISO } from 'date-fns';

import { AppText } from '@/components/ui/AppText';
import { weatherStyles as styles } from '@/styles/weather/weatherStyles';
import type { PlanWeather, WeatherDay } from '@/types/weather';
import { hourLabel, useDegrees } from '@/utils/weather/units';

import { AppleWeatherMark, WeatherIcon } from './WeatherBits';

function Strip({ days, picked, onPick }: { days: WeatherDay[]; picked: string | null; onPick: (d: string) => void }) {
  const deg = useDegrees();
  const row = (
    <View style={styles.strip}>
      {days.map((d) => (
        <Pressable
          key={d.date}
          onPress={() => onPick(d.date)}
          style={[styles.stripDay, { paddingVertical: 6 }, picked === d.date && styles.stripPicked]}
          accessibilityRole="button"
          accessibilityState={{ selected: picked === d.date }}
          accessibilityLabel={`${format(parseISO(d.date), 'EEEE')}: ${d.label}, ${deg(d.hi)} high, ${deg(d.lo)} low${d.kind === 'typical' ? ', usual for the date' : ''}. Tap for the day.`}
        >
          <View style={[{ alignItems: 'center', gap: 3 }, d.kind === 'typical' && styles.usual]}>
            <AppText style={styles.stripName}>{format(parseISO(d.date), days.length > 7 ? 'EEEEE d' : 'EEE')}</AppText>
            <WeatherIcon code={d.code} size={24} />
            <AppText style={styles.stripHi}>{deg(d.hi)}</AppText>
            <AppText style={styles.stripLo}>{deg(d.lo)}</AppText>
          </View>
        </Pressable>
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

// The tapped day: hour by hour for forecast days, a summary otherwise.
function DayDetail({ day }: { day: WeatherDay }) {
  const deg = useDegrees();
  const pct = (r: number) => `${Math.round(r * 100)}%`;
  const when = format(parseISO(day.date), 'EEEE, MMM d');
  const summary =
    day.kind === 'typical'
      ? `Usually ${deg(day.hi)} / ${deg(day.lo)} · rain in ${pct(day.rain)} of years`
      : day.kind === 'past'
        ? `${deg(day.hi)} / ${deg(day.lo)} · ${day.precip_mm >= 1 ? `${Math.round(day.precip_mm)} mm of rain` : 'dry'}`
        : `${deg(day.hi)} / ${deg(day.lo)} · ${pct(day.rain)} chance of rain${day.rain_from != null ? ` from ${hourLabel(day.rain_from)}` : ''}`;
  // Waking hours only (6am on); today starts from now anyway.
  const all = day.hours ?? [];
  const hours = all.filter((h) => h.hour >= 6).length >= 4 ? all.filter((h) => h.hour >= 6) : all;

  return (
    <View style={styles.detail}>
      <View style={styles.row}>
        <WeatherIcon code={day.code} size={30} />
        <View style={{ flex: 1 }}>
          <AppText style={styles.title}>{when}</AppText>
          <AppText style={styles.body}>
            {day.label[0].toUpperCase() + day.label.slice(1)} · {summary}
          </AppText>
        </View>
      </View>
      {hours.length ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 12 }}>
          <View style={{ flexDirection: 'row' }}>
            {hours.map((h) => (
              <View
                key={h.hour}
                style={styles.hourCell}
                accessibilityLabel={`${hourLabel(h.hour)}: ${deg(h.temp)}, ${pct(h.rain)} chance of rain`}
              >
                <AppText style={styles.hourName}>{hourLabel(h.hour)}</AppText>
                <WeatherIcon code={h.code} size={20} night={h.hour < 6 || h.hour >= 18} />
                <AppText style={styles.hourTemp}>{deg(h.temp)}</AppText>
                <AppText style={h.rain >= 0.2 ? styles.hourRain : styles.hourDry}>{pct(h.rain)}</AppText>
              </View>
            ))}
          </View>
        </ScrollView>
      ) : day.kind === 'typical' ? (
        <AppText style={[styles.meta, { marginTop: 8 }]}>Hour by hour shows up 10 days before.</AppText>
      ) : null}
    </View>
  );
}

export function TripWeatherCard({ weather, style }: { weather?: PlanWeather; style?: object }) {
  const deg = useDegrees();
  const [picked, setPicked] = useState<string | null>(null);
  if (!weather?.available || !weather.days?.length) return null;

  const days = weather.days;
  const pickedDay = days.find((d) => d.date === picked) ?? null;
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

      {forecastDays.length || past ? (
        <Strip days={days} picked={picked} onPick={(d) => setPicked(picked === d ? null : d)} />
      ) : null}

      {pickedDay ? <DayDetail day={pickedDay} /> : null}

      {forecastDays.length && t ? (
        <AppText style={[styles.meta, { marginTop: 8 }]}>
          Faded days are what those dates are usually like. They fill in 10 days out.
        </AppText>
      ) : null}

      <AppleWeatherMark url={weather.attribution_url} />
    </View>
  );
}
