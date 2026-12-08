import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { ChevronLeft } from 'lucide-react-native';

import { AppText } from '@/components/ui/AppText';
import { visaStyles as styles } from '@/styles/travel/visaStyles';
import { colors } from '@/theme/colors';

export function VisaHeader({ title, right }: { title: string; right?: React.ReactNode }) {
  return (
    <View style={styles.header}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Back"
        hitSlop={10}
        onPress={() => (router.canGoBack() ? router.back() : router.replace('/profile'))}
      >
        <ChevronLeft size={26} color={colors.text} />
      </Pressable>
      <AppText style={styles.heading}>{title}</AppText>
      {right}
    </View>
  );
}
