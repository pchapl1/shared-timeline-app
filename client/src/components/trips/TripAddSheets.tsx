// Bottom sheets for adding an idea or a booking to a trip.

import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  TextInput,
  View,
} from 'react-native';

import { format } from 'date-fns';

import { AppButton } from '@/components/ui/AppButton';
import { AppDatePickerModal } from '@/components/ui/AppDatePickerModal';
import { AppText } from '@/components/ui/AppText';
import { bookingKinds, ideaCategories } from '@/components/trips/tripPlanningMeta';
import { colors } from '@/theme/colors';
import { tripPageStyles as styles } from '@/styles/trips/tripPageStyles';

import type {
  NewTripBooking,
  NewTripIdea,
  TripBookingKind,
  TripIdeaCategory,
} from '@/types/trip';

type SheetProps = {
  visible: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
};

function Sheet({ visible, title, onClose, children }: SheetProps) {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <Pressable style={styles.sheetBackdrop} onPress={onClose}>
          <Pressable style={styles.sheet}>
            <View style={styles.sheetHandle} />
            <AppText style={styles.sheetTitle}>{title}</AppText>
            {children}
          </Pressable>
        </Pressable>
      </KeyboardAvoidingView>
    </Modal>
  );
}

function Chips<K extends string>({
  options,
  value,
  onChange,
}: {
  options: Record<K, { label: string }>;
  value: K;
  onChange: (key: K) => void;
}) {
  return (
    <View style={styles.chips}>
      {(Object.keys(options) as K[]).map((key) => {
        const selected = key === value;
        return (
          <Pressable
            key={key}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            style={[styles.chip, selected && styles.chipSelected]}
            onPress={() => onChange(key)}
          >
            <AppText style={[styles.chipText, selected && styles.chipTextSelected]}>
              {options[key].label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

type IdeaProps = {
  visible: boolean;
  tripId: number;
  saving: boolean;
  onClose: () => void;
  onSave: (idea: NewTripIdea) => void;
};

export function AddIdeaSheet({ visible, tripId, saving, onClose, onSave }: IdeaProps) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<TripIdeaCategory>('food');
  const [place, setPlace] = useState('');
  const [note, setNote] = useState('');

  function save() {
    if (!title.trim()) return;
    onSave({
      trip: tripId,
      title: title.trim(),
      category,
      place_name: place.trim(),
      note: note.trim(),
    });
    setTitle('');
    setPlace('');
    setNote('');
  }

  return (
    <Sheet visible={visible} title="Add an idea" onClose={onClose}>
      <TextInput
        style={styles.input}
        placeholder="What is it? e.g. Tsukiji Outer Market"
        placeholderTextColor={colors.textSubtle}
        value={title}
        onChangeText={setTitle}
        autoFocus
      />
      <Chips options={ideaCategories} value={category} onChange={setCategory} />
      <TextInput
        style={styles.input}
        placeholder="Where? (optional)"
        placeholderTextColor={colors.textSubtle}
        value={place}
        onChangeText={setPlace}
      />
      <TextInput
        style={styles.input}
        placeholder="Note (optional)"
        placeholderTextColor={colors.textSubtle}
        value={note}
        onChangeText={setNote}
      />
      <AppButton
        title={saving ? 'Saving…' : 'Save idea'}
        disabled={saving || !title.trim()}
        onPress={save}
        style={styles.saveButton}
      />
    </Sheet>
  );
}

type BookingProps = {
  visible: boolean;
  tripId: number;
  defaultDate: Date;
  saving: boolean;
  onClose: () => void;
  onSave: (booking: NewTripBooking) => void;
};

export function AddBookingSheet({
  visible,
  tripId,
  defaultDate,
  saving,
  onClose,
  onSave,
}: BookingProps) {
  const [kind, setKind] = useState<TripBookingKind>('flight');
  const [title, setTitle] = useState('');
  const [date, setDate] = useState<Date | null>(null);
  const [isPickingDate, setIsPickingDate] = useState(false);
  const [confirmation, setConfirmation] = useState('');
  const [note, setNote] = useState('');

  function save() {
    if (!title.trim()) return;
    onSave({
      trip: tripId,
      kind,
      title: title.trim(),
      date: date ? format(date, 'yyyy-MM-dd') : null,
      confirmation: confirmation.trim(),
      note: note.trim(),
    });
    setTitle('');
    setDate(null);
    setConfirmation('');
    setNote('');
  }

  return (
    <Sheet visible={visible} title="Add a booking" onClose={onClose}>
      <Chips options={bookingKinds} value={kind} onChange={setKind} />
      <TextInput
        style={styles.input}
        placeholder="What is it? e.g. SFO to Tokyo, JAL 1"
        placeholderTextColor={colors.textSubtle}
        value={title}
        onChangeText={setTitle}
      />
      <Pressable
        accessibilityRole="button"
        style={styles.input}
        onPress={() => setIsPickingDate(true)}
      >
        <AppText style={{ color: date ? colors.text : colors.textSubtle, fontSize: 16 }}>
          {date ? format(date, 'EEE, MMM d, yyyy') : 'Date (optional)'}
        </AppText>
      </Pressable>
      <TextInput
        style={styles.input}
        placeholder="Confirmation number (optional)"
        placeholderTextColor={colors.textSubtle}
        value={confirmation}
        onChangeText={setConfirmation}
        autoCapitalize="characters"
      />
      <TextInput
        style={styles.input}
        placeholder="Note (optional)"
        placeholderTextColor={colors.textSubtle}
        value={note}
        onChangeText={setNote}
      />
      <AppButton
        title={saving ? 'Saving…' : 'Save booking'}
        disabled={saving || !title.trim()}
        onPress={save}
        style={styles.saveButton}
      />
      <AppDatePickerModal
        isVisible={isPickingDate}
        value={date ?? defaultDate}
        onConfirm={(picked) => {
          setDate(picked);
          setIsPickingDate(false);
        }}
        onCancel={() => setIsPickingDate(false)}
      />
    </Sheet>
  );
}
