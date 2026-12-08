// The Timeline banner for a Someday place you're close to right now.

import { Pressable, View } from 'react-native';

import { router } from 'expo-router';
import { MapPin, X } from 'lucide-react-native';

import { AppText } from '@/components/ui/AppText';
import { useNearbySomeday } from '@/hooks/someday/useNearbySomeday';
import { colors } from '@/theme/colors';
import { somedayStyles as styles } from '@/styles/someday/somedayStyles';
import { formatDistance } from '@/utils/trips/itinerary';
import { SOMEDAY_NAME } from '@/utils/someday/somedayMeta';

export function NearbySomedayBanner() {
  const { nearby, dismiss } = useNearbySomeday();
  if (!nearby) return null;
  const { item, meters } = nearby;
  const both = item.heart_count > 1 ? ' · hearted by both of you' : '';

  return (
    <View style={styles.banner}>
      <Pressable
        accessibilityRole="button"
        style={styles.bannerMain}
        onPress={() =>
          router.push({
            pathname: '/circles/[id]/someday/[itemId]',
            params: { id: String(item.circle), itemId: String(item.id) },
          })
        }
      >
        <MapPin size={24} color={colors.onImage} />
        <View style={{ flex: 1 }}>
          <AppText style={styles.bannerTitle} numberOfLines={1}>
            You’re {formatDistance(meters)} from {item.title}
          </AppText>
          <AppText style={styles.bannerText} numberOfLines={1}>
            On your {SOMEDAY_NAME} list{both}
          </AppText>
        </View>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Hide for a week"
        hitSlop={10}
        onPress={() => dismiss(item.id)}
      >
        <X size={18} color={colors.textMuted} />
      </Pressable>
    </View>
  );
}
