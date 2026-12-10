import { Pressable, View } from 'react-native';

import { Photo as Image } from '@/components/ui/Photo';

import { AppText } from '@/components/ui/AppText';
import { brand, colors, withAlpha } from '@/theme/colors';
import { timelineHeroStyles as styles } from '@/styles/timeline/timelineHeroStyles';
import { getAbsoluteImageUrl } from '@/utils/images/images';
import { getMemoryImage } from '@/utils/timeline/getMemoryImage';
import { memoryYear, type HeroMemory } from '@/utils/timeline/pickHeroMemory';

type Props = {
  hero: HeroMemory;
  circleName?: string;
  onPress: () => void;
};

export function TimelineHero({ hero, circleName, onPress }: Props) {
  const { memory, kind } = hero;
  const imageUrl = getAbsoluteImageUrl(getMemoryImage(memory));
  const photoCount = memory.photos?.length ?? (memory.photo ? 1 : 0);

  const details = [
    circleName,
    photoCount > 1 ? `${photoCount} photos` : null,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Open ${memory.title}`}
      style={styles.card}
      onPress={onPress}
    >
      {imageUrl ? (
        <Image source={{ uri: imageUrl }} style={styles.image} contentFit="cover" />
      ) : null}

      <View style={styles.shade} />

      <AppText style={styles.year}>{memoryYear(memory)}</AppText>

      <View style={styles.footer}>
        <AppText style={styles.kicker}>
          {kind === 'onThisDay' ? 'On this day' : 'Latest memory'}
        </AppText>

        <AppText style={styles.title} numberOfLines={2}>
          {memory.title}
        </AppText>

        {details ? (
          <AppText variant="bodySmall" color={withAlpha(brand.white, 0.82)}>
            {details}
          </AppText>
        ) : null}
      </View>
    </Pressable>
  );
}
