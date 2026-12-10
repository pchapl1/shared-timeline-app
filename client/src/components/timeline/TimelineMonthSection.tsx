import { View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { TimelineMemoryRow } from '@/components/timeline/TimelineMemoryRow';
import { TripChapterCard } from '@/components/timeline/TripChapterCard';

import { timelineMonthSectionStyles as styles } from '@/styles/timeline/timelineMonthSectionStyles';

import type { Memory } from '@/types/memory';
import type { Trip } from '@/types/trip';
import type { TimelineMonth } from '@/types/timeline';

type Props = {
  month: TimelineMonth;
  circleNameById: Record<number, string>;
  onMemoryPress: (memory: Memory) => void;
  onTripPress: (trip: Trip) => void;
};

export function TimelineMonthSection({
  month,
  circleNameById,
  onMemoryPress,
  onTripPress,
}: Props) {
  return (
    <View style={styles.monthSection}>
      <AppText variant="h3" style={styles.monthLabel}>
        {month.monthLabel}
      </AppText>

      {month.items.map((item) =>
        item.kind === 'trip' ? (
          <TripChapterCard
            key={item.key}
            trip={item.trip}
            memories={item.memories}
            circleName={circleNameById[item.trip.circle]}
            onPress={() => onTripPress(item.trip)}
          />
        ) : (
          <TimelineMemoryRow
            key={item.key}
            memory={item.memory}
            circleName={circleNameById[item.memory.circle]}
            onPress={onMemoryPress}
          />
        )
      )}
    </View>
  );
}