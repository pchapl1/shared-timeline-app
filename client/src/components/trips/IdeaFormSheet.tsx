// Add or edit an idea. Adding starts with a place search (Apple Maps, free),
// which fills in the address, pin, website and phone. A pasted or shared link
// is read for a place name and searched too. Typing it in still works.
// Hikes add trail details and take AllTrails or Google Maps links.

import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Switch, TextInput, View } from 'react-native';

import { MapPin, Search } from 'lucide-react-native';

import { AppButton } from '@/components/ui/AppButton';
import { AppText } from '@/components/ui/AppText';
import { Chips, Sheet } from '@/components/trips/TripAddSheets';
import {
  categoryFromApple,
  ideaCategories,
  priceLabels,
} from '@/components/trips/tripPlanningMeta';
import { colors } from '@/theme/colors';
import { tripPageStyles as styles } from '@/styles/trips/tripPageStyles';
import { ideaStyles } from '@/styles/trips/ideaStyles';
import { expandShortLink, isTrailLink, readSharedPlace } from '@/utils/trips/sharedPlace';
import {
  difficultyLabels,
  imperial,
  inputFromKm,
  inputFromMetres,
  inputFromMinutes,
  kmFromInput,
  metresFromInput,
  minutesFromInput,
} from '@/utils/trips/hikeUnits';
import { isPlaceSearchAvailable, searchPlaces, type ApplePlace } from '../../../modules/apple-places';

import type { EditableIdeaFields, HikeDifficulty, TripIdea, TripIdeaCategory } from '@/types/trip';

type Near = { latitude: number; longitude: number } | null;

type Props = {
  visible: boolean;
  near: Near;
  placeLabel: string;
  saving: boolean;
  // Set when editing an idea.
  idea?: TripIdea | null;
  // Text or a link shared in from another app.
  sharedText?: string | null;
  onClose: () => void;
  onSave: (fields: EditableIdeaFields) => void;
  // Opens straight on a category, e.g. 'hike' from a sit's Hikes card.
  defaultCategory?: TripIdeaCategory;
};

const EMPTY: EditableIdeaFields = {
  title: '',
  category: 'food',
  place_name: '',
  note: '',
  link: '',
  address: '',
  latitude: null,
  longitude: null,
  phone: '',
  website: '',
  any_location: false,
  price_level: null,
  needs_booking: false,
  open_late: false,
  distance_km: null,
  elevation_m: null,
  duration_min: null,
  difficulty: '',
  dogs_ok: null,
};

type HikeText = { distance: string; climb: string; time: string };
const NO_HIKE_TEXT: HikeText = { distance: '', climb: '', time: '' };
const TRAIL_NAME = /\b(trail|trailhead|hike|loop|summit|falls|peak|ridge)\b/i;

function fieldsFromIdea(idea: TripIdea): EditableIdeaFields {
  const { title, category, place_name, note, link, address, latitude, longitude, phone, website,
    any_location, price_level, needs_booking, open_late } = idea;
  return { title, category, place_name, note, link, address, latitude, longitude, phone, website,
    any_location, price_level, needs_booking, open_late,
    distance_km: idea.distance_km ?? null, elevation_m: idea.elevation_m ?? null,
    duration_min: idea.duration_min ?? null, difficulty: idea.difficulty ?? '',
    dogs_ok: idea.dogs_ok ?? null };
}

function fieldsFromPlace(place: ApplePlace, current: EditableIdeaFields): EditableIdeaFields {
  return {
    ...current,
    title: place.name,
    category:
      current.category === 'hike' || TRAIL_NAME.test(place.name)
        ? 'hike'
        : categoryFromApple(place.category),
    place_name: place.neighborhood || place.city,
    address: place.address,
    latitude: place.latitude.toFixed(6),
    longitude: place.longitude.toFixed(6),
    phone: place.phone,
    website: place.website,
  };
}

const LINK_PATTERN = /https?:\/\//i;

export function IdeaFormSheet({
  visible,
  near,
  placeLabel,
  saving,
  idea,
  sharedText,
  onClose,
  onSave,
  defaultCategory,
}: Props) {
  const editing = !!idea;
  const [fields, setFields] = useState<EditableIdeaFields>(EMPTY);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<ApplePlace[]>([]);
  const [searching, setSearching] = useState(false);
  // 'search' until a place is picked or the person chooses to type it in.
  const [step, setStep] = useState<'search' | 'details'>('search');
  const [hikeText, setHikeText] = useState<HikeText>(NO_HIKE_TEXT);
  // From "Add a hike" it's a hike: the type row hides behind "Not a hike?".
  const [showTypes, setShowTypes] = useState(true);
  const searchId = useRef(0);

  // Start fresh each time the sheet opens.
  useEffect(() => {
    if (!visible) return;
    setResults([]);

    if (idea) {
      setFields(fieldsFromIdea(idea));
      setShowTypes(idea.category !== 'hike');
      setHikeText({
        distance: inputFromKm(idea.distance_km),
        climb: inputFromMetres(idea.elevation_m),
        time: inputFromMinutes(idea.duration_min),
      });
      setStep('details');
      return;
    }

    setFields({ ...EMPTY, category: defaultCategory ?? EMPTY.category });
    setHikeText(NO_HIKE_TEXT);
    setShowTypes(defaultCategory !== 'hike');
    setStep('search');
    setQuery(sharedText ?? '');
    if (sharedText) void runSearch(sharedText);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, idea, sharedText]);

  async function runSearch(text: string) {
    const id = ++searchId.current;
    let term = text.trim();
    let link = '';

    // A link (Google Maps, Apple Maps, Instagram, a website): pull the name out.
    if (LINK_PATTERN.test(term)) {
      const url = term.match(/https?:\/\/\S+/i)?.[0] ?? term;
      setSearching(true);
      const full = await expandShortLink(url);
      if (id !== searchId.current) return;
      setSearching(false);
      const shared = readSharedPlace(full);
      const trail = isTrailLink(full);
      link = shared.link;
      term = shared.title;
      setFields((current) => ({
        ...current,
        link: url,
        category: trail ? 'hike' : current.category,
        title: shared.title,
        address: shared.address,
        latitude: shared.latitude?.toFixed(6) ?? null,
        longitude: shared.longitude?.toFixed(6) ?? null,
      }));
    }

    if (term.length < 2 || !isPlaceSearchAvailable) {
      setResults([]);
      if (link) setStep('details');
      return;
    }

    setSearching(true);
    try {
      const sharedNear =
        link && fields.latitude
          ? { latitude: Number(fields.latitude), longitude: Number(fields.longitude) }
          : near;
      const found = await searchPlaces(term, sharedNear);
      if (id === searchId.current) setResults(found);
    } catch {
      if (id === searchId.current) setResults([]);
    } finally {
      if (id === searchId.current) setSearching(false);
    }
  }

  // Search as you type, after a short pause.
  useEffect(() => {
    if (!visible || step !== 'search' || LINK_PATTERN.test(query)) return;
    const timer = setTimeout(() => void runSearch(query), 300);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query]);

  function set<K extends keyof EditableIdeaFields>(key: K, value: EditableIdeaFields[K]) {
    setFields((current) => ({ ...current, [key]: value }));
  }

  function pick(place: ApplePlace) {
    setFields((current) => fieldsFromPlace(place, current));
    setStep('details');
  }

  function typeItIn() {
    setFields((current) => ({
      ...current,
      title: current.title || (LINK_PATTERN.test(query) ? '' : query.trim()),
    }));
    setStep('details');
  }

  function save() {
    if (!fields.title.trim()) return;
    const hike = fields.category === 'hike';
    onSave({
      ...fields,
      title: fields.title.trim(),
      note: fields.note.trim(),
      distance_km: hike ? kmFromInput(hikeText.distance) : null,
      elevation_m: hike ? metresFromInput(hikeText.climb) : null,
      duration_min: hike ? minutesFromInput(hikeText.time) : null,
      difficulty: hike ? fields.difficulty : '',
      dogs_ok: hike ? fields.dogs_ok : null,
    });
  }

  const isHike = fields.category === 'hike';

  const hasPlace = !!fields.address || fields.latitude != null;

  return (
    <Sheet visible={visible} title={editing ? (isHike ? 'Edit hike' : 'Edit idea') : defaultCategory === 'hike' ? 'Add a hike' : 'Add an idea'} onClose={onClose}>
      <ScrollView style={{ maxHeight: 560 }} keyboardShouldPersistTaps="handled">
        {step === 'search' ? (
          <>
            <View style={ideaStyles.searchBox}>
              <Search size={18} strokeWidth={1.8} color={colors.textSubtle} />
              <TextInput
                style={ideaStyles.searchInput}
                placeholder={
                  defaultCategory === 'hike'
                    ? `Search trails near ${placeLabel}, or paste a link`
                    : `Search places in ${placeLabel}, or paste a link`
                }
                placeholderTextColor={colors.textSubtle}
                value={query}
                onChangeText={setQuery}
                onSubmitEditing={() => void runSearch(query)}
                autoFocus
                autoCorrect={false}
                returnKeyType="search"
              />
              {searching && <ActivityIndicator color={colors.primary} />}
            </View>

            {results.map((place, index) => {
              const meta = ideaCategories[categoryFromApple(place.category)];
              const Icon = meta.icon;
              return (
                <Pressable
                  key={`${place.name}-${index}`}
                  accessibilityRole="button"
                  style={ideaStyles.result}
                  onPress={() => pick(place)}
                >
                  <View style={[ideaStyles.resultIcon, { backgroundColor: meta.tint }]}>
                    <Icon size={18} strokeWidth={1.8} color={colors.onImage} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <AppText style={ideaStyles.resultName} numberOfLines={1}>
                      {place.name}
                    </AppText>
                    <AppText style={ideaStyles.resultAddress} numberOfLines={1}>
                      {place.address}
                    </AppText>
                  </View>
                </Pressable>
              );
            })}

            {!isPlaceSearchAvailable && (
              <AppText style={styles.emptyText}>Place search works in the iPhone app.</AppText>
            )}

            <Pressable accessibilityRole="button" style={ideaStyles.linkButton} onPress={typeItIn}>
              <AppText style={ideaStyles.linkButtonText}>
                {query.trim() ? 'Can’t find it? Add it by name' : 'Add it by name instead'}
              </AppText>
            </Pressable>
          </>
        ) : (
          <>
            {hasPlace && !editing ? (
              <Pressable
                accessibilityRole="button"
                accessibilityHint="Search again"
                style={ideaStyles.picked}
                onPress={() => setStep('search')}
              >
                <MapPin size={20} strokeWidth={1.8} color={colors.primary} />
                <View style={{ flex: 1 }}>
                  <AppText style={ideaStyles.resultName} numberOfLines={1}>
                    {fields.title}
                  </AppText>
                  <AppText style={ideaStyles.resultAddress} numberOfLines={1}>
                    {fields.address || 'Pinned on the map'}
                  </AppText>
                </View>
                <AppText style={ideaStyles.linkButtonText}>Change</AppText>
              </Pressable>
            ) : (
              <>
                <TextInput
                  style={styles.input}
                  placeholder={isHike ? 'Trail name, e.g. Discovery Park Loop' : 'What is it? e.g. Half Acre Brewing'}
                  placeholderTextColor={colors.textSubtle}
                  value={fields.title}
                  onChangeText={(value) => set('title', value)}
                />
                <TextInput
                  style={styles.input}
                  placeholder="Where? (optional)"
                  placeholderTextColor={colors.textSubtle}
                  value={fields.place_name}
                  onChangeText={(value) => set('place_name', value)}
                />
              </>
            )}

            {showTypes || !isHike ? (
              <Chips
                options={ideaCategories}
                value={fields.category}
                onChange={(value: TripIdeaCategory) => set('category', value)}
              />
            ) : null}

            {isHike ? (
              <>
                <AppText style={styles.label}>Trail</AppText>
                <View style={ideaStyles.hikeRow}>
                  {(
                    [
                      ['distance', imperial() ? 'Miles' : 'Km', 'decimal-pad'],
                      ['climb', imperial() ? 'Climb, ft' : 'Climb, m', 'number-pad'],
                      ['time', 'Time, 1:30', 'numbers-and-punctuation'],
                    ] as const
                  ).map(([key, placeholder, keyboard]) => (
                    <TextInput
                      key={key}
                      style={[styles.input, ideaStyles.hikeInput]}
                      placeholder={placeholder}
                      placeholderTextColor={colors.textSubtle}
                      value={hikeText[key]}
                      onChangeText={(value) => setHikeText((t) => ({ ...t, [key]: value }))}
                      keyboardType={keyboard}
                    />
                  ))}
                </View>
                <View style={styles.chips}>
                  {(Object.keys(difficultyLabels) as Exclude<HikeDifficulty, ''>[]).map((key) => {
                    const selected = fields.difficulty === key;
                    return (
                      <Pressable
                        key={key}
                        accessibilityRole="button"
                        accessibilityState={{ selected }}
                        style={[styles.chip, selected && styles.chipSelected]}
                        onPress={() => set('difficulty', selected ? '' : key)}
                      >
                        <AppText style={[styles.chipText, selected && styles.chipTextSelected]}>
                          {difficultyLabels[key]}
                        </AppText>
                      </Pressable>
                    );
                  })}
                </View>
                <View style={ideaStyles.toggleRow}>
                  <AppText style={ideaStyles.toggleText}>Dogs allowed</AppText>
                  <Switch
                    value={!!fields.dogs_ok}
                    onValueChange={(value) => set('dogs_ok', value)}
                    trackColor={{ true: colors.primary, false: colors.border }}
                  />
                </View>
              </>
            ) : (
            <>
            <AppText style={styles.label}>Tags</AppText>
            <View style={styles.chips}>
              {priceLabels.map((label, index) => {
                const selected = fields.price_level === index + 1;
                return (
                  <Pressable
                    key={label}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    style={[styles.chip, selected && styles.chipSelected]}
                    onPress={() => set('price_level', selected ? null : index + 1)}
                  >
                    <AppText style={[styles.chipText, selected && styles.chipTextSelected]}>
                      {label}
                    </AppText>
                  </Pressable>
                );
              })}
              {(
                [
                  ['needs_booking', 'Needs booking'],
                  ['open_late', 'Open late'],
                ] as const
              ).map(([key, label]) => {
                const selected = fields[key];
                return (
                  <Pressable
                    key={key}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    style={[styles.chip, selected && styles.chipSelected]}
                    onPress={() => set(key, !selected)}
                  >
                    <AppText style={[styles.chipText, selected && styles.chipTextSelected]}>
                      {label}
                    </AppText>
                  </Pressable>
                );
              })}
            </View>

            <View style={ideaStyles.toggleRow}>
              <AppText style={ideaStyles.toggleText}>
                Any location: it has several spots, so show whichever is closest
              </AppText>
              <Switch
                value={fields.any_location}
                onValueChange={(value) => set('any_location', value)}
                trackColor={{ true: colors.primary, false: colors.border }}
              />
            </View>
            </>
            )}

            <TextInput
              style={styles.input}
              placeholder="Note (optional)"
              placeholderTextColor={colors.textSubtle}
              value={fields.note}
              onChangeText={(value) => set('note', value)}
              multiline
            />
            <TextInput
              style={styles.input}
              placeholder={isHike ? 'AllTrails or Google Maps link (optional)' : 'Link (optional): menu, Instagram, tickets'}
              placeholderTextColor={colors.textSubtle}
              value={fields.link}
              onChangeText={(value) => set('link', value)}
              autoCapitalize="none"
              keyboardType="url"
            />

            {!showTypes && isHike && (
              <Pressable accessibilityRole="button" style={ideaStyles.linkButton} onPress={() => setShowTypes(true)}>
                <AppText style={ideaStyles.linkButtonText}>Not a hike? Change type</AppText>
              </Pressable>
            )}

            <AppButton
              title={saving ? 'Saving…' : editing ? 'Save changes' : isHike ? 'Save hike' : 'Save idea'}
              disabled={saving || !fields.title.trim()}
              onPress={save}
              style={styles.saveButton}
            />
          </>
        )}
      </ScrollView>
    </Sheet>
  );
}
