// New memory, photos first (Phillip's pick, Dec 8): pick photos, the date
// and place fill themselves in from the photos, the title is optional, and
// "Goes in" chips choose the circle and trip on the same screen.

import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, Platform, Pressable, ScrollView, TextInput, View } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import * as ImagePicker from 'expo-image-picker';
import { Photo as Image } from '@/components/ui/Photo';
import { router, useLocalSearchParams } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { format } from 'date-fns';
import { CalendarDays, MapPin, Plus, X } from 'lucide-react-native';

import { AppScreen } from '@/components/ui/layout/AppScreen';
import { AppText } from '@/components/ui/AppText';
import { SunsetFill } from '@/components/ui/SunsetFill';
import { LocationSearch } from '@/components/search/LocationSearch';

import { createMemory } from '@/services/memories';
import { setSomedayDone } from '@/services/someday';
import { markHiked } from '@/services/sits';
import { useCircles } from '@/hooks/circles/useCircles';
import { useTrips } from '@/hooks/trips/useTrips';
import { factsFromAll, placeName } from '@/utils/photos/photoFacts';
import { askForPushOnce } from '@/utils/push/push';
import { localDay } from '@/utils/dates';

import { colors } from '@/theme/colors';
import { fonts } from '@/theme/typography';
import { newMemoryStyles as s } from '@/styles/memories/newMemoryStyles';
import { LoadingDots } from '@/components/ui/loading';

const LAST_CIRCLE = 'lastMemoryCircle';

export default function AddMemoryScreen() {
  // A checked-off trip idea or One day item opens this with details filled in.
  const prefill = useLocalSearchParams<{
    id?: string;
    tripId?: string;
    title?: string;
    date?: string;
    place?: string;
    latitude?: string;
    longitude?: string;
    somedayId?: string;
    // A finished hike: its stats and pets go in the story, and the hike
    // links to the memory.
    hikeId?: string;
    story?: string;
  }>();
  const queryClient = useQueryClient();
  const { data: allCircles = [] } = useCircles();
  const circles = useMemo(() => allCircles.filter((c) => !c.is_archived), [allCircles]);

  const startCircle = prefill.id && prefill.id !== 'new' ? Number(prefill.id) : null;
  const [circleId, setCircleId] = useState<number | null>(startCircle);
  const [tripId, setTripId] = useState<number | null>(prefill.tripId ? Number(prefill.tripId) : null);
  const [tripTouched, setTripTouched] = useState(!!prefill.tripId);

  const [assets, setAssets] = useState<ImagePicker.ImagePickerAsset[]>([]);
  const [title, setTitle] = useState(prefill.title ?? '');
  const [story, setStory] = useState(prefill.story ?? '');
  const [date, setDate] = useState<Date>(() => (prefill.date ? localDay(prefill.date) : new Date()));
  const [dateFromPhotos, setDateFromPhotos] = useState(false);
  const [showDate, setShowDate] = useState(false);
  const [place, setPlace] = useState(prefill.place ?? '');
  const [latitude, setLatitude] = useState(prefill.latitude ?? '');
  const [longitude, setLongitude] = useState(prefill.longitude ?? '');
  const [placeFromPhotos, setPlaceFromPhotos] = useState(false);
  const [editPlace, setEditPlace] = useState(false);
  const [saving, setSaving] = useState(false);

  // No circle given: use the one you added to last, else your first.
  useEffect(() => {
    if (circleId !== null || !circles.length) return;
    AsyncStorage.getItem(LAST_CIRCLE).then((v) => {
      const last = v ? circles.find((c) => c.id === Number(v)) : null;
      setCircleId((last ?? circles.find((c) => c.circle_type !== 'solo') ?? circles[0]).id);
    });
  }, [circles, circleId]);

  const { data: trips = [] } = useTrips(circleId ?? 0);
  const plans = trips;

  // Pick the trip the memory's date falls in, unless you chose one yourself.
  useEffect(() => {
    if (tripTouched) return;
    const day = format(date, 'yyyy-MM-dd');
    const match = plans.find((t) => t.start_date <= day && (t.end_date ?? t.start_date) >= day);
    setTripId(match ? match.id : null);
  }, [date, plans, tripTouched]);

  async function pickPhotos() {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: true,
      quality: 0.8,
      exif: true,
    });
    if (result.canceled) return;
    const next = [...assets, ...result.assets];
    setAssets(next);
    const facts = factsFromAll(next);
    if (facts.date && !prefill.date) {
      setDate(facts.date);
      setDateFromPhotos(true);
    }
    if (facts.latitude !== null && facts.longitude !== null && !latitude) {
      setLatitude(String(facts.latitude));
      setLongitude(String(facts.longitude));
      setPlaceFromPhotos(true);
      const name = await placeName(facts.latitude, facts.longitude);
      if (name) setPlace(name);
    }
  }

  function removePhoto(uri: string) {
    setAssets(assets.filter((a) => a.uri !== uri));
  }

  async function save() {
    if (!circleId) {
      Alert.alert('Where does it go?', 'Pick a circle for this memory.');
      return;
    }
    if (!assets.length && !title.trim()) {
      Alert.alert('Add a photo or a title', 'A memory needs at least one of them.');
      return;
    }
    const name = title.trim() || place.split(',')[0]?.trim() || format(date, 'MMMM d');
    setSaving(true);
    try {
      const created = await createMemory({
        circleId: String(circleId),
        trip: tripId,
        title: name,
        description: story,
        memoryDate: format(date, 'yyyy-MM-dd'),
        imageUris: assets.map((a) => a.uri),
        locationName: place,
        latitude: latitude || undefined,
        longitude: longitude || undefined,
      });
      AsyncStorage.setItem(LAST_CIRCLE, String(circleId)).catch(() => {});
      if (prefill.somedayId) {
        await setSomedayDone({ id: Number(prefill.somedayId), memory: created.data.id }).catch(() => undefined);
        queryClient.invalidateQueries({ queryKey: ['someday'] });
      }
      if (prefill.hikeId) {
        await markHiked(Number(prefill.hikeId), { memory: created.data.id }).catch(() => undefined);
        queryClient.invalidateQueries({ queryKey: ['tripIdeas'] });
        queryClient.invalidateQueries({ queryKey: ['hike-stats'] });
      }
      queryClient.invalidateQueries({ queryKey: ['memories'] });
      queryClient.invalidateQueries({ queryKey: ['trips', circleId] });
      queryClient.invalidateQueries({ queryKey: ['circles'] });
      router.replace({
        pathname: '/circles/[id]/memories/[memoryId]',
        params: { id: String(circleId), memoryId: String(created.data.id) },
      });
      setTimeout(() => askForPushOnce().catch(() => {}), 800);
    } catch (error: any) {
      console.error('Create memory error:', error.response?.data || error);
      Alert.alert('Couldn’t save the memory', 'Please try again.');
    } finally {
      setSaving(false);
    }
  }

  const chip = (label: string, on: boolean, onPress: () => void, key: string) => (
    <Pressable key={key} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={onPress} style={[s.chip, on && s.chipOn]}>
      <AppText style={[s.chipText, on && s.chipTextOn]} numberOfLines={1}>{label}</AppText>
    </Pressable>
  );

  return (
    <AppScreen padded={false}>
      <ScrollView contentContainerStyle={s.page} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <Pressable accessibilityRole="button" onPress={() => router.back()} hitSlop={10} style={s.cancel}>
          <X size={18} color={colors.textMuted} />
          <AppText style={s.cancelText}>Cancel</AppText>
        </Pressable>
        <AppText style={s.title}>New memory</AppText>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.photos}>
          {assets.map((a) => (
            <Pressable key={a.uri} accessibilityRole="button" accessibilityLabel="Remove photo" onLongPress={() => removePhoto(a.uri)}>
              <Image source={{ uri: a.uri }} style={s.photo} contentFit="cover" />
              <Pressable accessibilityRole="button" accessibilityLabel="Remove photo" hitSlop={6} onPress={() => removePhoto(a.uri)} style={s.removePhoto}>
                <X size={12} strokeWidth={3} color={colors.textInverse} />
              </Pressable>
            </Pressable>
          ))}
          <Pressable accessibilityRole="button" accessibilityLabel="Add photos" onPress={pickPhotos} style={[s.photo, s.addPhoto]}>
            <Plus size={26} color={colors.textSubtle} />
            {!assets.length ? <AppText style={s.addPhotoText}>Add photos</AppText> : null}
          </Pressable>
        </ScrollView>

        <Pressable accessibilityRole="button" onPress={() => setShowDate(true)} style={s.factRow}>
          <CalendarDays size={18} color={colors.primary} />
          <AppText style={s.factText}>{format(date, 'MMM d, yyyy')}</AppText>
          {dateFromPhotos ? <AppText style={s.factHint}>from photos</AppText> : <AppText style={s.factHint}>change</AppText>}
        </Pressable>
        {showDate && Platform.OS !== 'web' ? (
          <DateTimePicker
            value={date}
            mode="date"
            display={Platform.OS === 'ios' ? 'inline' : 'default'}
            maximumDate={new Date()}
            onChange={(_, picked) => {
              setShowDate(Platform.OS === 'ios');
              if (picked) {
                setDate(picked);
                setDateFromPhotos(false);
              }
            }}
          />
        ) : null}

        {editPlace || (!place && !placeFromPhotos) ? (
          <LocationSearch
            locationName={place}
            latitude={latitude}
            longitude={longitude}
            onChangeLocationName={(v) => { setPlace(v); setPlaceFromPhotos(false); }}
            onChangeLatitude={setLatitude}
            onChangeLongitude={setLongitude}
            containerStyle={{ marginTop: 12 }}
            inputStyle={s.input}
            labelStyle={s.label}
            label="Place"
            placeholder="Search a place (optional)"
          />
        ) : (
          <Pressable accessibilityRole="button" onPress={() => setEditPlace(true)} style={s.factRow}>
            <MapPin size={18} color={colors.primary} />
            <AppText style={s.factText} numberOfLines={1}>{place || 'Place from photos'}</AppText>
            <AppText style={s.factHint}>{placeFromPhotos ? 'from photos' : 'change'}</AppText>
          </Pressable>
        )}

        <AppText style={s.label}>Title (optional)</AppText>
        <TextInput
          value={title}
          onChangeText={setTitle}
          placeholder={place ? place.split(',')[0] : 'What was it?'}
          placeholderTextColor={colors.textSubtle}
          style={s.input}
        />

        <AppText style={s.label}>Story (optional)</AppText>
        <TextInput
          value={story}
          onChangeText={setStory}
          placeholder="What happened?"
          placeholderTextColor={colors.textSubtle}
          style={[s.input, { minHeight: 80, textAlignVertical: 'top' }]}
          multiline
        />

        <AppText style={s.label}>Goes in</AppText>
        <View style={s.chips}>
          {circles.map((c) =>
            chip(c.circle_type === 'solo' ? 'Just me' : c.name, c.id === circleId, () => {
              setCircleId(c.id);
              setTripId(null);
              setTripTouched(false);
            }, `c${c.id}`),
          )}
        </View>
        {plans.length > 0 && (
          <View style={[s.chips, { marginTop: 8 }]}>
            {chip('No trip', tripId === null, () => { setTripId(null); setTripTouched(true); }, 'none')}
            {plans.slice(0, 8).map((t) =>
              chip(t.title, t.id === tripId, () => { setTripId(t.id); setTripTouched(true); }, `t${t.id}`),
            )}
          </View>
        )}

        <Pressable accessibilityRole="button" disabled={saving} onPress={save} style={s.save}>
          <SunsetFill />
          {saving ? (
            <LoadingDots />
          ) : (
            <AppText style={{ fontSize: 16, fontFamily: fonts.bold, color: colors.textInverse }}>Save memory</AppText>
          )}
        </Pressable>
      </ScrollView>
    </AppScreen>
  );
}
