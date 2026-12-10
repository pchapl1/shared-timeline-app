// The small round photo for a circle. Falls back to the kind's emoji.

import { View } from 'react-native';
import { Photo as Image } from '@/components/ui/Photo';

import { AppText } from '@/components/ui/AppText';
import { colors } from '@/theme/colors';

import type { Circle } from '@/types/circle';

export const KIND_EMOJI: Record<string, string> = {
  couple: '💞',
  family: '🏡',
  friends: '🎉',
  travel_group: '🧭',
  solo: '🧭',
};

export function CircleAvatar({ circle, size = 40 }: { circle: Pick<Circle, 'avatar' | 'circle_type' | 'name'>; size?: number }) {
  const style = {
    width: size, height: size, borderRadius: size / 2, overflow: 'hidden' as const,
    backgroundColor: colors.surfaceMuted, alignItems: 'center' as const, justifyContent: 'center' as const,
  };
  return (
    <View style={style}>
      {circle.avatar ? (
        <Image source={{ uri: circle.avatar }} style={{ width: size, height: size }} />
      ) : (
        <AppText style={{ fontSize: size * 0.48 }}>{KIND_EMOJI[circle.circle_type] ?? '✨'}</AppText>
      )}
    </View>
  );
}
