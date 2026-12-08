// Who's bringing what: categories with how many are needed ("Sides 2 of 4").
// Anyone adds what they're bringing; the host can change the categories.

import { useState } from 'react';
import { Alert, Pressable, TextInput, View } from 'react-native';

import { Minus, Plus } from 'lucide-react-native';

import { AppButton } from '@/components/ui/AppButton';
import { AppText } from '@/components/ui/AppText';
import { personColor } from '@/components/trips/IdeaBits';
import { Sheet } from '@/components/trips/TripAddSheets';
import {
  useAddBringItem,
  useAddBringSlot,
  useBringSlots,
  useDeleteBringItem,
  useUpdateBringSlot,
} from '@/hooks/trips/useGathering';
import { colors } from '@/theme/colors';
import { gatheringStyles as styles } from '@/styles/trips/gatheringStyles';
import { ideaStyles } from '@/styles/trips/ideaStyles';
import { tripPageStyles } from '@/styles/trips/tripPageStyles';

import type { BringSlot, Trip } from '@/types/trip';

// "Sides" → "a side", "Dessert" → "a dessert", "Drinks" → "drinks".
function oneOf(name: string) {
  const lower = name.toLowerCase();
  if (lower === 'drinks') return 'drinks';
  return `a ${lower.endsWith('s') ? lower.slice(0, -1) : lower}`;
}

export function GatheringBringing({ trip }: { trip: Trip }) {
  const { data: slots = [] } = useBringSlots(trip.id);
  const addItem = useAddBringItem(trip.id);
  const deleteItem = useDeleteBringItem(trip.id);
  const addSlot = useAddBringSlot(trip.id);
  const updateSlot = useUpdateBringSlot(trip.id);

  const [slot, setSlot] = useState<BringSlot | null>(null);
  const [text, setText] = useState('');
  const [newCategory, setNewCategory] = useState(false);
  const [categoryName, setCategoryName] = useState('');

  const filled = slots.reduce((sum, s) => sum + Math.min(s.items.length, s.needed), 0);
  const needed = slots.reduce((sum, s) => sum + s.needed, 0);

  function save() {
    if (!slot || !text.trim()) return;
    addItem.mutate(
      { slot: slot.id, text: text.trim() },
      {
        onSuccess: () => {
          setSlot(null);
          setText('');
        },
        onError: () => Alert.alert('Error', 'Could not save that.'),
      }
    );
  }

  function saveCategory() {
    if (!categoryName.trim()) return;
    addSlot.mutate(
      { trip: trip.id, name: categoryName.trim(), needed: 1, order: slots.length },
      {
        onSuccess: () => {
          setNewCategory(false);
          setCategoryName('');
        },
      }
    );
  }

  return (
    <View>
      <View style={styles.card}>
        <AppText style={styles.cardLabel}>
          Who’s bringing what · {filled} of {needed} covered
        </AppText>

        {slots.map((s) => {
          const full = s.items.length >= s.needed;
          return (
            <View key={s.id}>
              <View style={styles.slotHeader}>
                <AppText style={styles.slotName}>{s.name}</AppText>
                {trip.is_host ? (
                  <View style={styles.stepper}>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Fewer ${s.name}`}
                      style={styles.stepperButton}
                      onPress={() => s.needed > 1 && updateSlot.mutate({ id: s.id, needed: s.needed - 1 })}
                    >
                      <Minus size={14} color={colors.text} />
                    </Pressable>
                    <AppText style={[styles.subtle, full && { color: colors.success }]}>
                      {s.items.length} of {s.needed}
                    </AppText>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`More ${s.name}`}
                      style={styles.stepperButton}
                      onPress={() => updateSlot.mutate({ id: s.id, needed: s.needed + 1 })}
                    >
                      <Plus size={14} color={colors.text} />
                    </Pressable>
                  </View>
                ) : (
                  <AppText style={[styles.subtle, full && { color: colors.success }]}>
                    {s.items.length} of {s.needed}
                  </AppText>
                )}
              </View>

              {s.items.map((item) => (
                <Pressable
                  key={item.id}
                  style={styles.item}
                  onLongPress={() =>
                    item.is_mine &&
                    Alert.alert('Not bringing it?', `Remove “${item.text}”?`, [
                      { text: 'Cancel', style: 'cancel' },
                      { text: 'Remove', style: 'destructive', onPress: () => deleteItem.mutate(item.id) },
                    ])
                  }
                >
                  <AppText style={[styles.text, { flex: 1 }]}>{item.text}</AppText>
                  <View style={styles.itemWho}>
                    <View style={[ideaStyles.face, { backgroundColor: personColor(item.user), borderColor: colors.surface }]}>
                      <AppText style={ideaStyles.faceText}>{item.username.slice(0, 1).toUpperCase()}</AppText>
                    </View>
                    <AppText style={styles.muted}>{item.is_mine ? 'You' : item.username}</AppText>
                  </View>
                </Pressable>
              ))}

              <Pressable accessibilityRole="button" style={{ paddingVertical: 10 }} onPress={() => setSlot(s)}>
                <AppText style={styles.link}>+ I’ll bring {oneOf(s.name)}</AppText>
              </Pressable>
            </View>
          );
        })}

        {trip.is_host && (
          <Pressable accessibilityRole="button" onPress={() => setNewCategory(true)}>
            <AppText style={[styles.subtle, { marginTop: 4 }]}>+ Add a category (ice, chairs, games…)</AppText>
          </Pressable>
        )}
      </View>

      <Sheet visible={!!slot} title={slot ? `I’ll bring ${oneOf(slot.name)}` : ''} onClose={() => setSlot(null)}>
        <TextInput
          style={tripPageStyles.input}
          placeholder="What is it? e.g. Mac and cheese"
          placeholderTextColor={colors.textSubtle}
          value={text}
          onChangeText={setText}
          onSubmitEditing={save}
          autoFocus
        />
        <AppButton title={addItem.isPending ? 'Saving…' : 'Save'} disabled={!text.trim()} onPress={save} />
      </Sheet>

      <Sheet visible={newCategory} title="New category" onClose={() => setNewCategory(false)}>
        <TextInput
          style={tripPageStyles.input}
          placeholder="e.g. Ice, Chairs, Games"
          placeholderTextColor={colors.textSubtle}
          value={categoryName}
          onChangeText={setCategoryName}
          autoFocus
        />
        <AppButton title="Add" disabled={!categoryName.trim()} onPress={saveCategory} />
      </Sheet>
    </View>
  );
}
