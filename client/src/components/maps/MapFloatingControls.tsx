import {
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
};

export function MapFloatingControls({
  onSearchPress,
  onMapTypePress,
  onZoomInPress,
  onZoomOutPress,
  onFitPress,
}: Props) {
  return (
    <View style={styles.container}>
      <TouchableOpacity style={styles.iconButton} activeOpacity={0.8} onPress={onFitPress}
        accessibilityRole="button"
        accessibilityLabel="Show everything">
        <LocateFixed size={CONTROL_ICON_SIZE} color={colors.text} />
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