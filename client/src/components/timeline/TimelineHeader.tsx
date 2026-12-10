import { CircleUserRound, Search } from 'lucide-react-native';
import { TouchableOpacity, View } from 'react-native';

import { Photo as Image } from '@/components/ui/Photo';

import { AppText } from '@/components/ui/AppText';

import { colors } from '@/theme/colors';
import { timelineHeaderStyles as styles } from '@/styles/timeline/timelineHeaderStyles';

type Props = {
  onSearchPress?: () => void;
  onProfilePress?: () => void;
};

export function TimelineHeader({
  onSearchPress,
  onProfilePress,
}: Props) {
  return (
    <View style={styles.headerRow}>
      <Image
        source={require('../../../assets/images/brand-symbol.png')}
        style={styles.symbol}
        accessibilityIgnoresInvertColors
      />

      <AppText variant="h1" style={styles.title}>
        timelines
      </AppText>

      <View style={styles.headerActions}>
        <TouchableOpacity
          style={styles.headerIconButton}
          activeOpacity={0.7}
          accessibilityRole="button"
          accessibilityLabel="Search memories"
          onPress={onSearchPress}
        >
          <Search
            size={22}
            strokeWidth={1.6}
            color={colors.text}
          />
        </TouchableOpacity>

        {onProfilePress && (
        <TouchableOpacity
          style={styles.headerIconButton}
          activeOpacity={0.7}
          accessibilityRole="button"
          accessibilityLabel="Your profile"
          onPress={onProfilePress}
        >
          <CircleUserRound
            size={22}
            strokeWidth={1.6}
            color={colors.text}
          />
        </TouchableOpacity>
        )}
      </View>
    </View>
  );
}