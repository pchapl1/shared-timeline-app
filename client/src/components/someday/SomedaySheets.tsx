// Adding to Someday: one box. Type a place and pick a match (it gets a pin),
// or just add what you typed ("Learn to surf"). Then a quick details step
// with the kind and your notes. Also the celebration when you tick one off.

import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, TextInput, View } from 'react-native';

import { Check, MapPin, Search, Sparkles } from 'lucide-react-native';
import { format, parseISO } from 'date-fns';

import { AppButton } from '@/components/ui/AppButton';
import { AppText } from '@/components/ui/AppText';
import { Chips, Sheet } from '@/components/trips/TripAddSheets';
import { categoryFromApple } from '@/components/trips/tripPlanningMeta';
import { colors } from '@/theme/colors';
import { somedayStyles as styles } from '@/styles/someday/somedayStyles';
import { SOMEDAY_NAME, somedayCategories } from '@/utils/someday/somedayMeta';
import { isPlaceSearchAvailable, searchPlaces, type ApplePlace } from '../../../modules/apple-places';

import type { SomedayCategory, SomedayFields, SomedayItem } from '@/types/someday';

const EMPTY: SomedayFields = {
  title: '',
  category: 'other',
  note: '',
  link: '',
  place_name: '',
  address: '',
  latitude: null,
  longitude: null,
};

function fromPlace(place: ApplePlace): SomedayFields {
  const kind = categoryFromApple(place.category);
  return {
    ...EMPTY,
    title: place.name,
    // Hotels and plain places are just "Place" here.
    category: kind === 'stay' || kind === 'other' ? 'place' : kind === 'hike' ? 'activity' : kind,
    place_name: place.city || place.address.split(',').slice(-2).join(',').trim(),
    address: place.address,
    latitude: place.latitude.toFixed(6),
    longitude: place.longitude.toFixed(6),
  };
}

function guessKind(text: string): SomedayCategory {
  const t = text.toLowerCase();
  if (/(eat|dinner|lunch|breakfast|restaurant|food|try the)/.test(t)) return 'food';
  if (/(drink|bar|wine|beer|cocktail)/.test(t)) return 'drink';
  if (/(learn|run|hike|surf|ski|dive|climb|ride|see a|go to a|concert|festival)/.test(t)) return 'activity';
  return 'other';
}

type AddProps = {
  visible: boolean;
  saving: boolean;
  // Set when editing.
  item?: SomedayItem | null;
  onClose: () => void;
  onSave: (fields: SomedayFields) => void;
};

export function SomedayAddSheet({ visible, saving, item, onClose, onSave }: AddProps) {
  const [step, setStep] = useState<'search' | 'details'>('search');
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<ApplePlace[]>([]);
  const [searching, setSearching] = useState(false);
  const [fields, setFields] = useState<SomedayFields>(EMPTY);
  const searchId = useRef(0);

  useEffect(() => {
    if (!visible) return;
    setResults([]);
    setQuery('');
    if (item) {
      const { title, category, note, link, place_name, address, latitude, longitude } = item;
      setFields({ title, category, note, link, place_name, address, latitude, longitude });
      setStep('details');
    } else {
      setFields(EMPTY);
      setStep('search');
    }
  }, [visible, item]);

  // Search as you type, after a short pause.
  useEffect(() => {
    if (step !== 'search') return;
    const term = query.trim();
    if (term.length < 2 || !isPlaceSearchAvailable) {
      setResults([]);
      return;
    }
    const id = ++searchId.current;
    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const found = await searchPlaces(term);
        if (id === searchId.current) setResults(found.slice(0, 5));
      } catch {
        if (id === searchId.current) setResults([]);
      } finally {
        if (id === searchId.current) setSearching(false);
      }
    }, 350);
    return () => clearTimeout(timer);
  }, [query, step]);

  function pick(place: ApplePlace) {
    setFields(fromPlace(place));
    setStep('details');
  }

  function justAdd() {
    const title = query.trim();
    if (!title) return;
    setFields({ ...EMPTY, title, category: guessKind(title) });
    setStep('details');
  }

  const set = (changes: Partial<SomedayFields>) => setFields((current) => ({ ...current, ...changes }));
  const hasPlace = fields.latitude != null && fields.longitude != null;

  return (
    <Sheet visible={visible} title={item ? 'Edit' : `Add to ${SOMEDAY_NAME}`} onClose={onClose}>
      <ScrollView style={{ maxHeight: 560 }} keyboardShouldPersistTaps="handled">
        {step === 'search' ? (
          <>
            <View style={styles.searchBox}>
              <Search size={18} color={colors.textSubtle} />
              <TextInput
                style={styles.searchInput}
                placeholder="A place, or anything: “Learn to surf”"
                placeholderTextColor={colors.textSubtle}
                value={query}
                onChangeText={setQuery}
                onSubmitEditing={justAdd}
                returnKeyType="done"
                autoFocus
              />
              {searching && <ActivityIndicator color={colors.textSubtle} />}
            </View>

            {results.length > 0 && <AppText style={styles.resultLabel}>PLACES</AppText>}
            {results.map((place) => (
              <Pressable
                key={`${place.name}-${place.latitude}-${place.longitude}`}
                accessibilityRole="button"
                style={styles.result}
                onPress={() => pick(place)}
              >
                <View style={[styles.resultIcon, { backgroundColor: somedayCategories.place.tint }]}>
                  <MapPin size={18} color={colors.onImage} />
                </View>
                <View style={{ flex: 1 }}>
                  <AppText style={styles.title} numberOfLines={1}>
                    {place.name}
                  </AppText>
                  <AppText style={styles.meta} numberOfLines={1}>
                    {place.address}
                  </AppText>
                </View>
              </Pressable>
            ))}

            {query.trim().length > 0 && (
              <Pressable accessibilityRole="button" style={styles.result} onPress={justAdd}>
                <View style={[styles.resultIcon, { backgroundColor: somedayCategories.other.tint }]}>
                  <Sparkles size={18} color={colors.onImage} />
                </View>
                <AppText style={[styles.title, { flex: 1 }]} numberOfLines={2}>
                  Just add “{query.trim()}”
                </AppText>
              </Pressable>
            )}

            {!isPlaceSearchAvailable && query.trim().length > 1 && (
              <AppText style={styles.meta}>Place search works in the iPhone app.</AppText>
            )}
          </>
        ) : (
          <>
            <AppText style={styles.fieldLabel}>What</AppText>
            <TextInput
              style={styles.input}
              value={fields.title}
              onChangeText={(title) => set({ title })}
              placeholder="Name"
              placeholderTextColor={colors.textSubtle}
            />

            {hasPlace && (
              <AppText style={[styles.meta, { marginBottom: 10 }]} numberOfLines={2}>
                📍 {fields.address || fields.place_name}
              </AppText>
            )}

            <AppText style={styles.fieldLabel}>Kind</AppText>
            <Chips
              options={somedayCategories}
              value={fields.category}
              onChange={(category) => set({ category })}
            />

            <AppText style={styles.fieldLabel}>Notes</AppText>
            <TextInput
              style={[styles.input, styles.notes]}
              value={fields.note}
              onChangeText={(note) => set({ note })}
              placeholder="Your thoughts, or a question for the others"
              placeholderTextColor={colors.textSubtle}
              multiline
            />

            <AppButton
              title={saving ? 'Saving…' : item ? 'Save' : 'Add it'}
              disabled={!fields.title.trim() || saving}
              onPress={() => onSave({ ...fields, title: fields.title.trim() })}
            />
          </>
        )}
      </ScrollView>
    </Sheet>
  );
}

type DoneProps = {
  item: SomedayItem | null;
  onMakeMemory: () => void;
  onClose: () => void;
};

// The moment you tick something off: a celebration, then one tap to make it
// a memory with the date and place filled in.
export function SomedayDoneSheet({ item, onMakeMemory, onClose }: DoneProps) {
  const since = item ? format(parseISO(item.created_at), 'MMMM yyyy') : '';
  return (
    <Sheet visible={!!item} title="" onClose={onClose}>
      <View style={styles.celebrate}>
        <View style={styles.celebrateBadge}>
          <Check size={44} strokeWidth={3} color={colors.textInverse} />
        </View>
        <AppText style={styles.celebrateTitle}>{item?.title}, done!</AppText>
        <AppText style={styles.celebrateText}>On your list since {since}</AppText>
      </View>
      <AppButton title="Make it a memory" onPress={onMakeMemory} />
      <Pressable accessibilityRole="button" style={styles.notNow} onPress={onClose}>
        <AppText style={styles.notNowText}>Not now</AppText>
      </Pressable>
    </Sheet>
  );
}
