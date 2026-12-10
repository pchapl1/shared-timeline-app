// Photos tab: every photo in the circle as a grid. Tap one to open its memory.

import { Pressable, View, useWindowDimensions } from 'react-native';
import { Photo as Image } from '@/components/ui/Photo';
import { router } from 'expo-router';

import { AppText } from '@/components/ui/AppText';
import { colors } from '@/theme/colors';
import { getAbsoluteImageUrl } from '@/utils/images/images';

import type { Memory } from '@/types/memory';

export function CirclePhotosTab({ circleId, memories }: { circleId: number; memories: Memory[] }) {
  const { width } = useWindowDimensions();
  const size = Math.floor((Math.min(width, 600) - 40 - 8) / 3);
  const photos = memories.flatMap((m) => {
    const list = m.photos?.length ? m.photos.map((p) => p.image) : m.photo ? [m.photo] : [];
    return list.map((uri, i) => ({ key: `${m.id}-${i}`, uri: getAbsoluteImageUrl(uri), memoryId: m.id }));
  });

  if (!photos.length) {
    return (
      <AppText style={{ textAlign: 'center', color: colors.textMuted, marginTop: 40, paddingHorizontal: 20 }}>
        No photos yet. Photos you add to memories show up here.
      </AppText>
    );
  }

  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4, paddingHorizontal: 20, paddingTop: 12 }}>
      {photos.map((p) => (
        <Pressable
          key={p.key}
          accessibilityRole="imagebutton"
          accessibilityLabel="Open this memory"
          onPress={() =>
            router.push({
              pathname: '/circles/[id]/memories/[memoryId]',
              params: { id: String(circleId), memoryId: String(p.memoryId) },
            })
          }
        >
          <Image source={{ uri: p.uri ?? undefined }} style={{ width: size, height: size, borderRadius: 10, backgroundColor: colors.surfaceMuted }} />
        </Pressable>
      ))}
    </View>
  );
}
