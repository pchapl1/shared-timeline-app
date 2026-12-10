import { Image } from 'expo-image';
import { MapPin } from 'lucide-react-native';
import { Text, View } from 'react-native';

import { colors } from '@/theme/colors';
import { mapPhotoMarkerStyles as styles } from '@/styles/maps/mapPhotoMarkerStyles';

type Props = {
  imageUrl?: string | null;
  count?: number;
  isSelected?: boolean;
  ringColor?: string; // the circle's colour when showing all circles
};

/** A memory's photo as a glowing rounded tile. Groups show a count. */
export function MapPhotoMarker({ imageUrl, count = 1, isSelected, ringColor }: Props) {
  return (
    <View style={styles.container}>
      <View
        style={[
          styles.photoRing,
          ringColor ? { borderColor: ringColor, borderWidth: 3, shadowColor: ringColor } : null,
          isSelected && styles.selectedPhotoRing,
        ]}
      >
        {imageUrl ? (
          <Image source={{ uri: imageUrl }} style={styles.photo} contentFit="cover" />
        ) : (
          <View style={styles.placeholder}>
            <MapPin size={22} color={colors.primary} />
          </View>
        )}
      </View>
      {count > 1 ? (
        <View style={styles.countBadge}>
          <Text style={styles.clusterCountText}>{count}</Text>
        </View>
      ) : null}
    </View>
  );
}
