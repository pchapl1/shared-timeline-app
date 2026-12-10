// Appearance: follow the sun (default), match the phone, dark or light.

import { ScrollView, View } from 'react-native';

import { Check } from 'lucide-react-native';

import { AppText } from '@/components/ui/AppText';
import { BackLink, Row } from '@/components/me/PageBits';
import { useAppTheme, type AppearancePref } from '@/context/ThemeContext';
import { colors } from '@/theme/colors';
import { meStyles as styles } from '@/styles/me/meStyles';
import { setTempPref, usesFahrenheit, useTempPref, type TempPref } from '@/utils/weather/units';

const OPTIONS: { key: AppearancePref; title: string; meta: string }[] = [
  { key: 'sun', title: 'Follow the sun', meta: 'Cream in the morning, violet at dusk, deep night late. Uses sunrise and sunset where you are' },
  { key: 'system', title: 'Match my phone', meta: 'Dark or light, the same as your iPhone' },
  { key: 'dark', title: 'Dark', meta: 'Night violet, all day' },
  { key: 'light', title: 'Light', meta: 'Warm cream, all day' },
];

const TEMP_OPTIONS: { key: TempPref; title: string; meta?: string }[] = [
  { key: 'auto', title: 'Automatic', meta: `Follows your iPhone (${usesFahrenheit('auto') ? '°F' : '°C'} now)` },
  { key: 'f', title: 'Fahrenheit (°F)' },
  { key: 'c', title: 'Celsius (°C)' },
];

export default function AppearanceScreen() {
  const { preference, setPreference } = useAppTheme();
  const temp = useTempPref();

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.pageContent}>
      <BackLink label="Settings" />
      <AppText style={styles.pageTitle}>Appearance</AppText>

      <View style={styles.list}>
        {OPTIONS.map((o, i) => (
          <Row
            key={o.key}
            title={o.title}
            meta={o.meta}
            last={i === OPTIONS.length - 1}
            onPress={() => setPreference(o.key)}
            right={preference === o.key ? <Check size={20} color={colors.primary} /> : undefined}
          />
        ))}
      </View>

      <AppText style={[styles.pageTitle, { fontSize: 20, marginTop: 24 }]}>Temperature</AppText>
      <View style={styles.list}>
        {TEMP_OPTIONS.map((o, i) => (
          <Row
            key={o.key}
            title={o.title}
            meta={o.meta}
            last={i === TEMP_OPTIONS.length - 1}
            onPress={() => setTempPref(o.key)}
            right={temp === o.key ? <Check size={20} color={colors.primary} /> : undefined}
          />
        ))}
      </View>
    </ScrollView>
  );
}
