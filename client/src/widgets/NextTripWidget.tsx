// Home and lock screen widget: your next trip and how many days to go.
// Rendered by iOS from these props (SwiftUI via Expo UI), not by React Native.

import { HStack, Spacer, Text, VStack } from '@expo/ui/swift-ui';
import { font, foregroundStyle, padding, widgetURL } from '@expo/ui/swift-ui/modifiers';
import { createWidget, type WidgetEnvironment } from 'expo-widgets';

export type NextTripProps = {
  title: string;      // "Lisbon"
  when: string;       // "Mar 12 – 19"
  daysToGo: number;   // 0 when the trip is on
  dayOf: string;      // "Day 3 of 8" while on, else ''
  url: string;        // timelines://circles/1/trips/21
  empty: boolean;
};

const ORANGE = '#FF8A3D';
const IVORY = '#FFF6EE';
const MUTED = '#CDBBDD';

const NextTrip = (p: NextTripProps, env: WidgetEnvironment) => {
  'widget';
  const big = p.empty ? '–' : p.daysToGo > 0 ? String(p.daysToGo) : 'Now';
  const small = p.empty ? 'No trips planned' : p.daysToGo > 0 ? (p.daysToGo === 1 ? 'day to go' : 'days to go') : p.dayOf;

  if (env.widgetFamily === 'accessoryInline') {
    return <Text modifiers={[widgetURL(p.url)]}>{p.empty ? 'No trips planned' : `${p.title} · ${p.daysToGo > 0 ? `${p.daysToGo}d` : p.dayOf}`}</Text>;
  }
  if (env.widgetFamily === 'accessoryRectangular' || env.widgetFamily === 'accessoryCircular') {
    return (
      <VStack alignment="leading" spacing={0} modifiers={[widgetURL(p.url)]}>
        <Text modifiers={[font({ size: 13, weight: 'semibold' })]}>{p.empty ? 'Timelines' : p.title}</Text>
        <Text modifiers={[font({ size: 22, weight: 'bold' })]}>{big}</Text>
        <Text modifiers={[font({ size: 11 })]}>{small}</Text>
      </VStack>
    );
  }
  return (
    <VStack alignment="leading" spacing={2} modifiers={[padding({ all: 4 }), widgetURL(p.url)]}>
      <Text modifiers={[font({ size: 12, weight: 'semibold' }), foregroundStyle(ORANGE)]}>NEXT TRIP</Text>
      <Text modifiers={[font({ size: 18, weight: 'bold' }), foregroundStyle(IVORY)]}>{p.empty ? 'Plan one' : p.title}</Text>
      <Spacer />
      <HStack alignment="bottom" spacing={4}>
        <Text modifiers={[font({ size: 40, weight: 'bold', design: 'rounded' }), foregroundStyle(ORANGE)]}>{big}</Text>
      </HStack>
      <Text modifiers={[font({ size: 12 }), foregroundStyle(MUTED)]}>{small}</Text>
      {env.widgetFamily === 'systemMedium' && !p.empty ? (
        <Text modifiers={[font({ size: 12 }), foregroundStyle(MUTED)]}>{p.when}</Text>
      ) : null}
    </VStack>
  );
};

export default createWidget<NextTripProps>('NextTrip', NextTrip);
