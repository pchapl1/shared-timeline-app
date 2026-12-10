// Weather inside the itinerary (Phillip's picks, Dec 8): each day's
// forecast, the weather at each stop, a swap offer when rain hits an
// outdoor stop, and "Good for today": ideas that fit the day's weather.

import { Pressable, View } from 'react-native';
import { format, parseISO } from 'date-fns';
import { Search, Sparkles, Umbrella } from 'lucide-react-native';

import { AppText } from '@/components/ui/AppText';
import { weatherStyles as styles } from '@/styles/weather/weatherStyles';
import { colors } from '@/theme/colors';
import type { TripIdea } from '@/types/trip';
import type { PlanWeather, StopWeather, WeatherDay, WeatherSuggestion } from '@/types/weather';
import { hourLabel, useDegrees } from '@/utils/weather/units';

import { WeatherChip, WeatherIcon } from './WeatherBits';

export function dayWeather(weather: PlanWeather | undefined, date: string | null) {
  if (!weather?.available || !date) return undefined;
  return weather.days?.find((d) => d.date === date);
}

export function DayWeatherChip({ day }: { day?: WeatherDay }) {
  const deg = useDegrees();
  if (!day) return null;
  const extra = day.rain_from != null ? ` · rain from ${hourLabel(day.rain_from)}` : day.kind === 'typical' ? ' · usual' : '';
  return <WeatherChip code={day.code} text={`${deg(day.hi)} / ${deg(day.lo)}${extra}`} />;
}

export function StopWeatherLine({ info }: { info?: StopWeather }) {
  const deg = useDegrees();
  if (!info || info.temp == null) return null;
  const wet = (info.rain ?? 0) >= 0.5;
  // Rain matters outdoors; indoors, just the temperature.
  const text = info.outdoor
    ? `${deg(info.temp)} · ${wet ? `${Math.round((info.rain ?? 0) * 100)}% rain` : (info.rain ?? 0) < 0.2 ? 'dry' : info.label}`
    : `${deg(info.temp)} · indoors`;
  return (
    <View style={styles.stopLine}>
      <WeatherIcon code={info.code} size={13} />
      <AppText style={[styles.stopText, wet && info.outdoor && styles.stopWet]}>{text}</AppText>
    </View>
  );
}

type TipProps = {
  date: string;
  weather?: PlanWeather;
  ideas: TripIdea[];
  onSchedule?: (idea: TripIdea, date: string | null, time?: string | null) => void;
  onFindIndoor?: () => void;
};

export function DayWeatherTips({ date, weather, ideas, onSchedule, onFindIndoor }: TipProps) {
  if (!weather?.available || !onSchedule) return null;
  const byId = new Map(ideas.map((i) => [i.id, i]));
  const tips = (weather.suggestions ?? []).filter((s) => s.date === date);
  const good = weather.good_for?.[date];
  const goodIdeas = (good?.ideas ?? []).map((id) => byId.get(id)).filter(Boolean) as TripIdea[];
  const searchIndoor = weather.rainy_spots?.includes(date) && onFindIndoor;

  function apply(s: WeatherSuggestion) {
    const a = byId.get(s.idea);
    if (!a) return;
    if (s.kind === 'swap' && s.other) {
      const b = byId.get(s.other);
      if (!b) return;
      onSchedule!(a, b.scheduled_date ?? null, b.scheduled_time ?? null);
      onSchedule!(b, a.scheduled_date ?? null, a.scheduled_time ?? null);
    } else if (s.kind === 'move' && s.to) {
      onSchedule!(a, s.to, a.scheduled_time ?? null);
    }
  }

  if (!tips.length && !goodIdeas.length && !searchIndoor) return null;

  return (
    <View>
      {tips.map((s) => (
        <View key={`${s.kind}-${s.idea}`} style={styles.tip}>
          <Umbrella size={18} color={colors.rain} strokeWidth={1.8} />
          <View style={{ flex: 1 }}>
            <AppText style={styles.tipText}>{s.text}</AppText>
            <View style={styles.tipActions}>
              <Pressable accessibilityRole="button" hitSlop={6} onPress={() => apply(s)}>
                <AppText style={styles.tipAction}>{s.kind === 'swap' ? 'Swap them' : 'Move it'}</AppText>
              </Pressable>
            </View>
          </View>
        </View>
      ))}

      {goodIdeas.length ? (
        <View style={styles.good}>
          <View style={[styles.row, { gap: 6 }]}>
            <Sparkles size={13} color={colors.textSubtle} />
            <AppText style={[styles.goodTitle, { marginBottom: 0 }]}>
              {good?.mood === 'rainy' ? 'GOOD FOR A RAINY DAY' : 'GOOD FOR TODAY’S WEATHER'}
            </AppText>
          </View>
          {goodIdeas.map((idea) => (
            <View key={idea.id} style={styles.goodRow}>
              <AppText style={styles.goodName} numberOfLines={1}>
                {idea.title}
              </AppText>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Add ${idea.title} to ${format(parseISO(date), 'EEEE')}`}
                hitSlop={8}
                onPress={() => onSchedule!(idea, date, null)}
              >
                <AppText style={styles.goodAdd}>+ Add</AppText>
              </Pressable>
            </View>
          ))}
        </View>
      ) : null}

      {searchIndoor ? (
        <Pressable accessibilityRole="button" style={[styles.good, styles.row]} onPress={onFindIndoor}>
          <Search size={16} color={colors.primary} />
          <AppText style={[styles.tipAction, { flex: 1 }]}>Rain likely. Find rainy-day spots nearby</AppText>
        </Pressable>
      ) : null}
    </View>
  );
}

// Days in the forecast with nothing planned yet, and something worth
// suggesting for them.
export function FreeWeatherDays({
  weather, plannedDates, ideas, onSchedule, onFindIndoor, dayLabelStyle,
}: Omit<TipProps, 'date'> & { plannedDates: string[]; dayLabelStyle?: object }) {
  if (!weather?.available) return null;
  const free = (weather.days ?? []).filter(
    (d) => d.kind === 'forecast' && !plannedDates.includes(d.date)
      && (weather.good_for?.[d.date] || weather.rainy_spots?.includes(d.date))
      && (!weather.today || d.date >= weather.today),
  );
  if (!free.length) return null;
  return (
    <View>
      {free.map((d) => (
        <View key={d.date} style={{ marginTop: 14 }}>
          <View style={[styles.between, { marginBottom: 2 }]}>
            <AppText style={[dayLabelStyle, { marginTop: 0 }]}>
              {format(parseISO(d.date), 'EEE, MMM d')} · nothing planned
            </AppText>
            <DayWeatherChip day={d} />
          </View>
          <DayWeatherTips date={d.date} weather={weather} ideas={ideas} onSchedule={onSchedule}
            onFindIndoor={onFindIndoor} />
        </View>
      ))}
    </View>
  );
}
