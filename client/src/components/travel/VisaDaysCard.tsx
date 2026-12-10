// The Visas & days card on the Me tab.

import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { ChevronRight } from 'lucide-react-native';

import { AppText } from '@/components/ui/AppText';
import { useVisaSummary } from '@/hooks/travel/useVisaSummary';
import { visaStyles as styles } from '@/styles/travel/visaStyles';
import { colors } from '@/theme/colors';

import { DaysRing } from './TravelBits';

export function VisaDaysCard() {
  const v = useVisaSummary();
  const s = v.summary;
  const empty = !v.stays.length && !v.passports.length;

  return (
    <View>
      <AppText style={[styles.label, { marginTop: 4 }]}>VISAS & DAYS</AppText>
      <Pressable accessibilityRole="button" style={styles.card} onPress={() => router.push('/visas')}>
        {empty ? (
          <View style={styles.between}>
            <View style={{ flex: 1, paddingRight: 10 }}>
              <AppText style={styles.title}>Track your Schengen days and visas</AppText>
              <AppText style={styles.meta}>90 in 180 count, warnings before you go over, and what to apply for</AppText>
            </View>
            <ChevronRight size={20} color={colors.textSubtle} />
          </View>
        ) : v.freeMovement ? (
          <View style={styles.between}>
            <View style={{ flex: 1 }}>
              <AppText style={styles.label}>SCHENGEN</AppText>
              <AppText style={styles.big}>No day limit</AppText>
              <AppText style={styles.meta}>{v.stays.length} stays saved · visas for your trips</AppText>
            </View>
            <ChevronRight size={20} color={colors.textSubtle} />
          </View>
        ) : (
          <View style={{ flexDirection: 'row', gap: 16, alignItems: 'center' }}>
            <DaysRing used={s.used} size={104} />
            <View style={{ flex: 1 }}>
              <AppText style={styles.label}>SCHENGEN</AppText>
              <AppText style={[styles.big, s.left <= 14 && { color: s.left <= 0 ? colors.danger : colors.warning }]}>
                {s.over ? `${s.used - 90} days over` : `${s.left} days left`}
              </AppText>
              <AppText style={styles.meta}>
                {v.schengenHereName
                  ? `You’re in ${v.schengenHereName} now · day ${s.stayDay}`
                  : s.back[0]
                    ? `+${s.back[0].count} back from ${s.back[0].from.slice(5).replace('-', '/')}`
                    : 'Not in the Schengen area'}
              </AppText>
            </View>
          </View>
        )}
      </Pressable>
    </View>
  );
}
