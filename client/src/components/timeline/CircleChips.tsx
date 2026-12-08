import { Pressable, ScrollView } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { circleChipsStyles as styles } from '@/styles/timeline/circleChipsStyles';
import type { Circle } from '@/types/circle';

type Props = {
  circles: Circle[];
  selectedCircleId: number | null;
  onSelect: (circleId: number | null) => void;
};

export function CircleChips({ circles, selectedCircleId, onSelect }: Props) {
  const chips = [
    { id: null as number | null, name: 'Everyone' },
    ...circles.map((circle) => ({ id: circle.id, name: circle.name })),
  ];

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.row}
      contentContainerStyle={styles.content}
    >
      {chips.map((chip) => {
        const isSelected = chip.id === selectedCircleId;

        return (
          <Pressable
            key={chip.id ?? 'all'}
            accessibilityRole="button"
            accessibilityState={{ selected: isSelected }}
            style={[styles.chip, isSelected && styles.selectedChip]}
            onPress={() => onSelect(chip.id)}
          >
            <AppText style={[styles.label, isSelected && styles.selectedLabel]}>
              {chip.name}
            </AppText>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}
