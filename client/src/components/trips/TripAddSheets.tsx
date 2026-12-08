// Bottom sheets for adding an idea or a booking to a trip.

import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  TextInput,
  View,
} from 'react-native';

import { format, parseISO } from 'date-fns';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { extractTextFromImage, isSupported } from 'expo-text-extractor';
import { ScanText } from 'lucide-react-native';

import { AppButton } from '@/components/ui/AppButton';
import { AppDatePickerModal } from '@/components/ui/AppDatePickerModal';
import { AppText } from '@/components/ui/AppText';
import { bookingKinds, ideaCategories } from '@/components/trips/tripPlanningMeta';
import { colors } from '@/theme/colors';
import { tripPageStyles as styles } from '@/styles/trips/tripPageStyles';
import { readBookingText } from '@/utils/trips/readBookingText';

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

type DateField = 'date' | 'endDate';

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
  const [endDate, setEndDate] = useState<Date | null>(null);
  const [time, setTime] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [note, setNote] = useState('');
  const [picking, setPicking] = useState<DateField | null>(null);

  // Screenshot reading: the picked image and which fields it filled.
  const [shotUri, setShotUri] = useState<string | null>(null);
  const [reading, setReading] = useState(false);
  const [filled, setFilled] = useState<Set<string>>(new Set());

  const spansDays = kind === 'lodging' || kind === 'car';

  function reset() {
    setTitle('');
    setDate(null);
    setEndDate(null);
    setTime('');
    setConfirmation('');
    setNote('');
    setShotUri(null);
    setFilled(new Set());
  }

  async function readScreenshot() {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 1,
    });
    if (result.canceled || !result.assets?.[0]) return;

    const uri = result.assets[0].uri;
    setShotUri(uri);
    setReading(true);

    try {
      const lines = await extractTextFromImage(uri);
      const guess = readBookingText(lines, defaultDate.getFullYear());
      const got = new Set<string>();

      if (guess.kind && guess.kind !== 'other') {
        setKind(guess.kind);
        got.add('kind');
      }
      if (guess.title) {
        setTitle(guess.title);
        got.add('title');
      }
      if (guess.date) {
        setDate(parseISO(guess.date));
        got.add('date');
      }
      if (guess.endDate) {
        setEndDate(parseISO(guess.endDate));
        got.add('endDate');
      }
      if (guess.time) {
        setTime(guess.time);
        got.add('time');
      }
      if (guess.confirmation) {
        setConfirmation(guess.confirmation);
        got.add('confirmation');
      }

      setFilled(got);
      if (got.size === 0) {
        Alert.alert('Nothing found', 'Couldn’t read booking details from that image. You can type them in.');
      }
    } catch {
      Alert.alert('Couldn’t read it', 'Something went wrong reading that screenshot. You can type the details in.');
    } finally {
      setReading(false);
    }
  }

  function save() {
    if (!title.trim()) return;
    const cleanTime = /^\d{1,2}:\d{2}$/.test(time.trim()) ? time.trim() : null;
    onSave({
      trip: tripId,
      kind,
      title: title.trim(),
      date: date ? format(date, 'yyyy-MM-dd') : null,
      end_date: spansDays && endDate ? format(endDate, 'yyyy-MM-dd') : null,
      time: cleanTime,
      confirmation: confirmation.trim(),
      note: note.trim(),
    });
    reset();
  }

  const inputStyle = (field: string) => [styles.input, filled.has(field) && styles.inputFilled];

  return (
    <Sheet visible={visible} title="Add a booking" onClose={onClose}>
      {isSupported && (
        <View style={styles.shotRow}>
          {shotUri ? <Image source={{ uri: shotUri }} style={styles.shotThumb} contentFit="cover" /> : null}
          <Pressable accessibilityRole="button" style={styles.shotButton} onPress={readScreenshot} disabled={reading}>
            {reading ? (
              <ActivityIndicator color={colors.primary} />
            ) : (
              <ScanText size={22} strokeWidth={1.6} color={colors.primary} />
            )}
            <AppText style={styles.shotText}>
              {reading
                ? 'Reading your screenshot…'
                : shotUri
                  ? 'Filled in from your screenshot (in orange). Check it, then save. Tap to pick another.'
                  : 'Pick a screenshot of the confirmation and the details fill in.'}
            </AppText>
          </Pressable>
        </View>
      )}

      <Chips options={bookingKinds} value={kind} onChange={setKind} />
      <TextInput
        style={inputStyle('title')}
        placeholder="What is it? e.g. SFO to Tokyo, JAL 1"
        placeholderTextColor={colors.textSubtle}
        value={title}
        onChangeText={setTitle}
      />
      <View style={styles.inputRow}>
        <Pressable
          accessibilityRole="button"
          style={[...inputStyle('date'), styles.inputHalf]}
          onPress={() => setPicking('date')}
        >
          <AppText style={{ color: date ? colors.text : colors.textSubtle, fontSize: 16 }}>
            {date ? format(date, 'EEE, MMM d') : spansDays ? 'From' : 'Date'}
          </AppText>
        </Pressable>
        {spansDays ? (
          <Pressable
            accessibilityRole="button"
            style={[...inputStyle('endDate'), styles.inputHalf]}
            onPress={() => setPicking('endDate')}
          >
            <AppText style={{ color: endDate ? colors.text : colors.textSubtle, fontSize: 16 }}>
              {endDate ? format(endDate, 'EEE, MMM d') : 'Until'}
            </AppText>
          </Pressable>
        ) : (
          <TextInput
            style={[...inputStyle('time'), styles.inputHalf]}
            placeholder="Time, e.g. 11:05"
            placeholderTextColor={colors.textSubtle}
            value={time}
            onChangeText={setTime}
            keyboardType="numbers-and-punctuation"
          />
        )}
      </View>
      <TextInput
        style={inputStyle('confirmation')}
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
        isVisible={picking !== null}
        value={(picking === 'endDate' ? endDate ?? date : date) ?? defaultDate}
        minimumDate={picking === 'endDate' && date ? date : undefined}
        onConfirm={(picked) => {
          if (picking === 'endDate') setEndDate(picked);
          else setDate(picked);
          setPicking(null);
        }}
        onCancel={() => setPicking(null)}
      />
    </Sheet>
  );
}
