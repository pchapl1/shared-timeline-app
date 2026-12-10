import { Modal, Pressable, View } from 'react-native';
import Svg, { Defs, RadialGradient, Rect, Stop, Circle as SvgCircle } from 'react-native-svg';

import { AppText } from '@/components/ui/AppText';
import type { MapPrefs } from '@/hooks/maps/useMapPrefs';
import { mapExtrasStyles as styles } from '@/styles/maps/mapExtrasStyles';
import { colors } from '@/theme/colors';

const STYLES = [
  // Swatches picture the map styles themselves, so they're fixed colours.
  { key: 'dark', label: 'Dark', swatch: ['#1D1A2B', '#2E2A40'] },
  { key: 'light', label: 'Light', swatch: ['#EFE9DD', '#A9CFE0'] },
  { key: 'satellite', label: 'Satellite', swatch: ['#3E5B34', '#0E2A47'] },
] as const;

function PinPreview({ kind }: { kind: 'photos' | 'dots' | 'glow' }) {
  if (kind === 'photos') {
    return (
      <View style={[styles.swatch, { flexDirection: 'row', gap: 4, alignItems: 'center', justifyContent: 'center' }]}>
        {[colors.sunset[3], colors.sunset[1]].map((c) => (
          <View key={c} style={{ width: 20, height: 20, borderRadius: 6, backgroundColor: c, borderWidth: 1.5, borderColor: colors.text }} />
        ))}
      </View>
    );
  }
  if (kind === 'dots') {
    return (
      <View style={[styles.swatch, { flexDirection: 'row', gap: 5, alignItems: 'center', justifyContent: 'center' }]}>
        {[colors.primary, colors.accent, colors.warning].map((c) => (
          <View key={c} style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: c }} />
        ))}
      </View>
    );
  }
  return (
    <Svg width={44} height={30}>
      <Defs>
        <RadialGradient id="g" cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor={colors.primary} stopOpacity={0.95} />
          <Stop offset="1" stopColor={colors.accent} stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Rect width={44} height={30} fill="transparent" />
      <SvgCircle cx={22} cy={15} r={15} fill="url(#g)" />
    </Svg>
  );
}

export function MapSettingsSheet({
  visible, prefs, onChange, onClose,
}: {
  visible: boolean;
  prefs: MapPrefs;
  onChange: (patch: Partial<MapPrefs>) => void;
  onClose: () => void;
}) {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={styles.sheet} onPress={() => {}}>
          <View style={styles.grabber} />
          <AppText style={styles.sheetTitle}>Map</AppText>

          <AppText style={styles.label}>MAP STYLE</AppText>
          <View style={styles.options}>
            {STYLES.map((s) => {
              const on = prefs.style === s.key;
              return (
                <Pressable
                  key={s.key}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: on }}
                  style={[styles.option, on && styles.optionOn]}
                  onPress={() => onChange({ style: s.key })}
                >
                  <View style={[styles.swatch, { backgroundColor: s.swatch[0], borderBottomWidth: 10, borderBottomColor: s.swatch[1] }]} />
                  <AppText style={styles.optionText}>{s.label}</AppText>
                </Pressable>
              );
            })}
          </View>

          <AppText style={styles.label}>PINS</AppText>
          <View style={styles.options}>
            {(['photos', 'dots', 'glow'] as const).map((k) => {
              const on = prefs.pins === k;
              return (
                <Pressable
                  key={k}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: on }}
                  style={[styles.option, on && styles.optionOn]}
                  onPress={() => onChange({ pins: k })}
                >
                  <PinPreview kind={k} />
                  <AppText style={styles.optionText}>
                    {k === 'photos' ? 'Photos' : k === 'dots' ? 'Dots by circle' : 'Glow'}
                  </AppText>
                </Pressable>
              );
            })}
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
