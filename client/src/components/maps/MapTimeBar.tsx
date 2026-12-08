// Drag or tap through your years; Play replays them one by one.

import { useEffect, useRef, useState } from 'react';
import { Pressable, View, type GestureResponderEvent } from 'react-native';
import { Pause, Play } from 'lucide-react-native';

import { AppText } from '@/components/ui/AppText';
import { mapExtrasStyles as styles } from '@/styles/maps/mapExtrasStyles';
import { colors } from '@/theme/colors';

export function MapTimeBar({
  years, year, onYear,
}: {
  years: number[];
  year: number | null; // null = all years
  onYear: (y: number | null) => void;
}) {
  const [width, setWidth] = useState(1);
  const [playing, setPlaying] = useState(false);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const last = years[years.length - 1];
  const current = year ?? last;
  const index = Math.max(0, years.indexOf(current));
  const share = years.length > 1 ? index / (years.length - 1) : 1;

  useEffect(() => {
    if (!playing) return;
    let i = 0;
    onYear(years[0]);
    timer.current = setInterval(() => {
      i += 1;
      if (i >= years.length) {
        setPlaying(false);
        onYear(null);
        return;
      }
      onYear(years[i]);
    }, 1200);
    return () => {
      if (timer.current) clearInterval(timer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing]);

  function pick(e: GestureResponderEvent) {
    const x = Math.max(0, Math.min(width, e.nativeEvent.locationX));
    const i = Math.round((x / width) * (years.length - 1));
    setPlaying(false);
    onYear(years[i] === last ? null : years[i]);
  }

  if (years.length < 2) return null;
  // Label a handful of years so they never crowd.
  const step = Math.ceil(years.length / 5);
  const labels = years.filter((_, i) => i % step === 0 || i === years.length - 1);

  return (
    <View style={styles.timeBar}>
      <View style={styles.years}>
        {labels.map((y) => (
          <AppText key={y} style={[styles.year, y === current && styles.yearOn]}>
            {y}
          </AppText>
        ))}
      </View>
      <View
        style={styles.track}
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
        onStartShouldSetResponder={() => true}
        onMoveShouldSetResponder={() => true}
        onResponderGrant={pick}
        onResponderMove={pick}
        accessibilityRole="adjustable"
        accessibilityLabel="Year"
        accessibilityValue={{ text: year ? `Up to ${year}` : 'All years' }}
      >
        <View style={styles.trackLine}>
          <View style={[styles.trackFill, { width: `${share * 100}%` }]} />
        </View>
        <View style={[styles.knob, { left: `${share * 100}%` }]} pointerEvents="none" />
      </View>
      <View style={styles.timeFoot}>
        <AppText style={styles.timeLabel}>{year ? `Up to ${year}` : 'All years'}</AppText>
        <Pressable accessibilityRole="button" style={styles.play} onPress={() => setPlaying((p) => !p)}>
          {playing ? <Pause size={15} color={colors.primary} /> : <Play size={15} color={colors.primary} />}
          <AppText style={styles.playText}>{playing ? 'Pause' : 'Play'}</AppText>
        </Pressable>
      </View>
    </View>
  );
}
