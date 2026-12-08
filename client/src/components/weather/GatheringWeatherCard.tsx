// Weather for a gathering (Phillip's pick, Dec 8): the forecast for its
// day and time, an Outdoors switch, and a rain plan. When an outdoor
// gathering looks wet, the host hears about it 3 days ahead.

import { useEffect, useState } from 'react';
import { Pressable, Switch, TextInput, View } from 'react-native';
import { Umbrella } from 'lucide-react-native';

import { AppText } from '@/components/ui/AppText';
import { useSetPlanWeather } from '@/hooks/weather/useWeather';
import { weatherStyles as styles } from '@/styles/weather/weatherStyles';
import { colors } from '@/theme/colors';
import type { Trip } from '@/types/trip';
import type { PlanWeather } from '@/types/weather';
import { hourLabel, useDegrees } from '@/utils/weather/units';

import { AppleWeatherMark, WeatherIcon } from './WeatherBits';

export function GatheringWeatherCard({ trip, weather, style }: { trip: Trip; weather?: PlanWeather; style?: object }) {
  const deg = useDegrees();
  const save = useSetPlanWeather(trip.id);
  const [plan, setPlan] = useState(weather?.rain_plan ?? '');
  const [editing, setEditing] = useState(false);
  useEffect(() => setPlan(weather?.rain_plan ?? ''), [weather?.rain_plan]);

  const g = weather?.gathering;
  if (!weather?.available || !g) return null;
  const canEdit = !trip.is_guest;
  const outdoors = weather.outdoors;
  const t = weather.typical;
  const chance = Math.round(g.rain * 100);

  let headline: string;
  let sub: string;
  if (g.kind === 'typical' && t) {
    headline = `Usually ${deg(t.hi)} / ${deg(t.lo)} in ${t.period}`;
    sub = `${t.label[0].toUpperCase() + t.label.slice(1)}. The forecast comes 10 days before.`;
  } else if (g.kind === 'past') {
    headline = `${deg(g.temp)} · ${g.label}`;
    sub = 'The weather on the day';
  } else {
    headline = chance >= 30
      ? `${chance}% rain${g.hour != null ? ` at ${hourLabel(g.hour)}` : ''} · ${deg(g.temp)}`
      : `${deg(g.temp)} · ${g.label}${g.hour != null ? ` at ${hourLabel(g.hour)}` : ''}`;
    sub = 'Forecast, updated every hour';
  }

  function savePlan() {
    setEditing(false);
    if (plan.trim() !== weather!.rain_plan) save.mutate({ rain_plan: plan.trim() });
  }

  return (
    <View style={[styles.card, style]}>
      <AppText style={styles.label}>WEATHER</AppText>
      <View style={[styles.row, { marginTop: 10 }]}>
        <WeatherIcon code={g.code} size={36} />
        <View style={{ flex: 1 }}>
          <AppText style={styles.title}>{headline}</AppText>
          <AppText style={styles.meta}>{sub}</AppText>
        </View>
      </View>

      {canEdit ? (
        <View style={[styles.between, { marginTop: 12 }]}>
          <View style={{ flex: 1 }}>
            <AppText style={styles.body}>Outdoors</AppText>
            <AppText style={styles.meta}>Rain warnings for this gathering</AppText>
          </View>
          <Switch
            value={outdoors}
            onValueChange={(value) => save.mutate({ outdoors: value })}
            trackColor={{ true: colors.success, false: colors.surfaceMuted }}
            thumbColor={colors.text}
          />
        </View>
      ) : null}

      {canEdit && outdoors && !g.warn && !weather.rain_plan && !editing ? (
        <Pressable accessibilityRole="button" hitSlop={6} onPress={() => setEditing(true)} style={{ marginTop: 10 }}>
          <AppText style={styles.tipAction}>Add a rain plan</AppText>
        </Pressable>
      ) : null}

      {outdoors && (g.warn || weather.rain_plan || editing) ? (
        <View style={styles.warn}>
          <Umbrella size={18} color={colors.rain} strokeWidth={1.8} />
          <View style={{ flex: 1 }}>
            {g.warn ? (
              <AppText style={styles.tipText}>
                Rain looks likely.{' '}
                {weather.rain_plan ? 'Your rain plan:' : 'Add a rain plan so everyone knows where to go.'}
              </AppText>
            ) : (
              <AppText style={styles.tipText}>Rain plan</AppText>
            )}
            {canEdit && (editing || !weather.rain_plan) ? (
              <TextInput
                value={plan}
                onChangeText={setPlan}
                onFocus={() => setEditing(true)}
                onBlur={savePlan}
                onSubmitEditing={savePlan}
                placeholder="e.g. Move to our place, 12 Elm St"
                placeholderTextColor={colors.textSubtle}
                returnKeyType="done"
                maxLength={300}
                style={styles.input}
              />
            ) : weather.rain_plan ? (
              <Pressable disabled={!canEdit} onPress={() => setEditing(true)}>
                <AppText style={[styles.tipText, { fontWeight: '600', marginTop: 4 }]}>{weather.rain_plan}</AppText>
                {canEdit ? <AppText style={[styles.tipAction, { marginTop: 6 }]}>Edit</AppText> : null}
              </Pressable>
            ) : null}
          </View>
        </View>
      ) : null}

      <AppleWeatherMark url={weather.attribution_url} />
    </View>
  );
}
