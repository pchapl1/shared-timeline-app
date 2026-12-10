import {
  Expand,
  Layers,
  LocateFixed,
} from 'lucide-react-native';

import { TouchableOpacity, View } from 'react-native';

import { colors } from '@/theme/colors';
import { mapFloatingControlsStyles as styles } from '@/styles/maps/mapFloatingControlsStyles';

const CONTROL_ICON_SIZE = 17;

type Props = {
  onSearchPress?: () => void;
  onMapTypePress: () => void;
  onZoomInPress?: () => void;
  onZoomOutPress?: () => void;
  onFitPress: () => void;
  onLocatePress?: () => void;
};

export function MapFloatingControls({
  onSearchPress,
  onMapTypePress,
  onZoomInPress,
  onZoomOutPress,
  onFitPress,
  onLocatePress,
}: Props) {
  return (
    <View style={styles.container}>
      {onLocatePress ? (
        <TouchableOpacity style={styles.iconButton} activeOpacity={0.8} onPress={onLocatePress}
          accessibilityRole="button"
          accessibilityLabel="Where I am">
          <LocateFixed size={CONTROL_ICON_SIZE} color={colors.text} />
        </TouchableOpacity>
      ) : null}

      <TouchableOpacity style={styles.iconButton} activeOpacity={0.8} onPress={onFitPress}
        accessibilityRole="button"
        accessibilityLabel="Show everything">
        <Expand size={CONTROL_ICON_SIZE} color={colors.text} />
      </TouchableOpacity>

      {/* <TouchableOpacity style={styles.iconButton} activeOpacity={0.8} onPress={onFilterPress}>
        <SlidersHorizontal size={CONTROL_ICON_SIZE} color={colors.text} />
      </TouchableOpacity> */}

      <TouchableOpacity style={styles.iconButton} activeOpacity={0.8} onPress={onMapTypePress}
        accessibilityRole="button"
        accessibilityLabel="Map style and pins">
        <Layers size={CONTROL_ICON_SIZE} color={colors.text} />
      </TouchableOpacity>
    </View>
  );
}