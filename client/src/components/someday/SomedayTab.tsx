// The circle's Someday list, inside Plans. Starts sorted by hearts; once
// someone drags a row, that order is kept for the whole circle until
// "Sort by hearts" resets it. Done things sit in their own section.

import { useState } from 'react';
import { Alert, Pressable, View } from 'react-native';

import { router } from 'expo-router';
import { Plus } from 'lucide-react-native';

import { AppText } from '@/components/ui/AppText';
import { SunsetFill } from '@/components/ui/SunsetFill';
import { DragList } from '@/components/someday/DragList';
import { SOMEDAY_ROW_HEIGHT, SomedayDoneRow, SomedayRow } from '@/components/someday/SomedayBits';
import { SomedayAddSheet } from '@/components/someday/SomedaySheets';
import {
  useCreateSomeday,
  useReorderSomeday,
  useSomeday,
  useSortSomedayByHearts,
  useToggleSomedayHeart,
} from '@/hooks/someday/useSomeday';
import { colors } from '@/theme/colors';
import { somedayStyles as styles } from '@/styles/someday/somedayStyles';
import { SOMEDAY_SUBTITLE, splitSomeday } from '@/utils/someday/somedayMeta';

import type { SomedayItem } from '@/types/someday';
import { SkeletonList } from '@/components/ui/loading';

export function SomedayTab({ circleId }: { circleId: number }) {
  const { data: items = [], isLoading } = useSomeday(circleId);
  const create = useCreateSomeday();
  const toggleHeart = useToggleSomedayHeart(circleId);
  const reorder = useReorderSomeday(circleId);
  const sortByHearts = useSortSomedayByHearts(circleId);
  const [adding, setAdding] = useState(false);

  const { open, done } = splitSomeday(items);
  const handOrdered = open.some((item) => item.position != null);

  function openItem(item: SomedayItem) {
    router.push({
      pathname: '/circles/[id]/someday/[itemId]',
      params: { id: String(circleId), itemId: String(item.id) },
    });
  }

  return (
    <View>
      <AppText style={styles.subtitle}>{SOMEDAY_SUBTITLE}</AppText>

      <View style={styles.toolbar}>
        <AppText style={styles.orderText}>
          {open.length < 2 ? '' : handOrdered ? 'Your order · drag the dots to move' : 'Most loved first · drag the dots to move'}
        </AppText>
        {handOrdered && (
          <Pressable accessibilityRole="button" onPress={() => sortByHearts.mutate()}>
            <AppText style={styles.linkText}>Sort by hearts</AppText>
          </Pressable>
        )}
        <Pressable accessibilityRole="button" style={styles.addButton} onPress={() => setAdding(true)}>
          <SunsetFill />
          <Plus size={16} strokeWidth={2.4} color={colors.textInverse} />
          <AppText style={styles.addButtonText}>Add</AppText>
        </Pressable>
      </View>

      {isLoading && <SkeletonList variant="rows" />}

      {!isLoading && items.length === 0 && (
        <View style={styles.empty}>
          <AppText style={styles.title}>Nothing here yet</AppText>
          <AppText style={[styles.meta, { textAlign: 'center' }]}>
            Places you want to see, food to try, things to do together one day.
          </AppText>
        </View>
      )}

      <DragList
        items={open}
        rowHeight={SOMEDAY_ROW_HEIGHT}
        keyOf={(item) => item.id}
        onReorder={(ids) => reorder.mutate(ids)}
        renderRow={(item, handle, dragging) => (
          <SomedayRow
            item={item}
            handle={open.length > 1 ? handle : undefined}
            dragging={dragging}
            onOpen={() => openItem(item)}
            onToggleHeart={() => toggleHeart.mutate(item.id)}
          />
        )}
      />

      {done.length > 0 && <AppText style={styles.doneHeader}>DONE · {done.length}</AppText>}
      {done.map((item) => (
        <SomedayDoneRow key={item.id} item={item} onOpen={() => openItem(item)} />
      ))}

      <SomedayAddSheet
        visible={adding}
        saving={create.isPending}
        onClose={() => setAdding(false)}
        onSave={(fields) =>
          create.mutate(
            { ...fields, circle: circleId },
            {
              onSuccess: () => setAdding(false),
              onError: () => Alert.alert('Error', 'Could not add it.'),
            }
          )
        }
      />
    </View>
  );
}
