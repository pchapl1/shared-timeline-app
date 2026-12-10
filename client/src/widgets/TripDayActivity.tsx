// Live Activity for travel days: on the lock screen and Dynamic Island while
// a trip is on, with the day count and what's next on the itinerary.

import { HStack, Spacer, Text, VStack } from '@expo/ui/swift-ui';
import { font, foregroundStyle, padding } from '@expo/ui/swift-ui/modifiers';
import { createLiveActivity } from 'expo-widgets';

export type TripDayProps = {
  title: string;     // "Lisbon"
  dayOf: string;     // "Day 3 of 8"
  next: string;      // "17:05 TAP TP204" or ''
};

const ORANGE = '#FF8A3D';
const MUTED = '#CDBBDD';

const TripDay = (p: TripDayProps) => {
  'widget';
  return {
    banner: (
      <HStack modifiers={[padding({ all: 14 })]}>
        <VStack alignment="leading" spacing={2}>
          <Text modifiers={[font({ size: 13, weight: 'semibold' }), foregroundStyle(ORANGE)]}>{p.dayOf}</Text>
          <Text modifiers={[font({ size: 20, weight: 'bold' })]}>{p.title}</Text>
          {p.next ? <Text modifiers={[font({ size: 13 }), foregroundStyle(MUTED)]}>{`Next: ${p.next}`}</Text> : null}
        </VStack>
        <Spacer />
      </HStack>
    ),
    compactLeading: <Text modifiers={[foregroundStyle(ORANGE)]}>{p.title}</Text>,
    compactTrailing: <Text>{p.dayOf.replace('Day ', 'D')}</Text>,
    minimal: <Text modifiers={[foregroundStyle(ORANGE)]}>{p.dayOf.replace(/Day (\d+).*/, '$1')}</Text>,
    expandedLeading: <Text modifiers={[font({ weight: 'bold' })]}>{p.title}</Text>,
    expandedTrailing: <Text modifiers={[foregroundStyle(ORANGE)]}>{p.dayOf}</Text>,
    expandedBottom: p.next ? <Text modifiers={[foregroundStyle(MUTED)]}>{`Next: ${p.next}`}</Text> : <Text> </Text>,
  };
};

export default createLiveActivity<TripDayProps>('TripDay', TripDay);
