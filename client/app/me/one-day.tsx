// Every One day list you're on, grouped by circle.

import { Pressable, ScrollView, View } from 'react-native';

import { router } from 'expo-router';

import { AppText } from '@/components/ui/AppText';
import { BackLink } from '@/components/me/PageBits';
import { SomedayRow } from '@/components/someday/SomedayBits';
import { useCircles } from '@/hooks/circles/useCircles';
import { useSomeday, useToggleSomedayHeart } from '@/hooks/someday/useSomeday';
import { meStyles as styles } from '@/styles/me/meStyles';
import { SOMEDAY_NAME, SOMEDAY_SUBTITLE } from '@/utils/someday/somedayMeta';

import type { SomedayItem } from '@/types/someday';

function CircleList({ circleId, name, items }: { circleId: number; name: string; items: SomedayItem[] }) {
  const toggleHeart = useToggleSomedayHeart(circleId);
  return (
    <View>
      <Pressable
        accessibilityRole="button"
        onPress={() => router.push({ pathname: '/circles/[id]', params: { id: String(circleId) } })}
      >
        <AppText style={styles.group}>{name.toUpperCase()} · {items.length}</AppText>
      </Pressable>
      {items.map((item) => (
        <SomedayRow
          key={item.id}
          item={item}
          onOpen={() =>
            router.push({
              pathname: '/circles/[id]/someday/[itemId]',
              params: { id: String(circleId), itemId: String(item.id) },
            })
          }
          onToggleHeart={() => toggleHeart.mutate(item.id)}
        />
      ))}
    </View>
  );
}

export default function AllOneDayScreen() {
  const { data: items = [] } = useSomeday();
  const { data: circles = [] } = useCircles();
  const open = items.filter((item) => !item.done_at);

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.pageContent}>
      <BackLink label="Me" />
      <AppText style={styles.pageTitle}>{SOMEDAY_NAME}</AppText>
      <AppText style={styles.note}>{SOMEDAY_SUBTITLE}. Add things from a circle’s Plans tab.</AppText>

      {open.length === 0 && <AppText style={[styles.body, { marginTop: 20 }]}>Nothing on your lists yet.</AppText>}

      {circles.map((circle) => {
        const mine = open.filter((item) => item.circle === circle.id);
        return mine.length ? <CircleList key={circle.id} circleId={circle.id} name={circle.name} items={mine} /> : null;
      })}
    </ScrollView>
  );
}
