// Add a house-sit (Phillip's picks, Dec 8): share the TrustedHousesitters
// screenshots, the phone reads the city, dates, times, pet parent and pets,
// you check them and save. The screenshots stay on the sit as photos.
// Sits are just for the two of you, so "Who's with you?" starts on your
// partner.

import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, Switch, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { format, parseISO } from 'date-fns';
import { Photo as Image } from '@/components/ui/Photo';
import * as ImagePicker from 'expo-image-picker';
import { extractTextFromImage } from 'expo-text-extractor';
import { Cat, Dog, PawPrint, ScanText, Trash2, X } from 'lucide-react-native';

import { AppScreen } from '@/components/ui/layout/AppScreen';
import { AppText } from '@/components/ui/AppText';
import { SunsetFill } from '@/components/ui/SunsetFill';
import { LocationSearch } from '@/components/search/LocationSearch';
import { PeoplePicker, circleForPeople } from '@/components/trips/create/PeoplePicker';
import { SitWhen, type SitWhenValue } from '@/components/trips/housesit/SitWhen';
import { Chips } from '@/components/trips/TripAddSheets';

import { useCircles } from '@/hooks/circles/useCircles';
import { useMe } from '@/hooks/me/useMe';
import { createTrip } from '@/services/trips';
import { addPet, addSitPhoto } from '@/services/sits';
import { getJustMeCircle } from '@/services/circles';
import { searchPlaces } from '../../../../modules/apple-places';
import { readSitText, type PetGuess } from '@/utils/trips/readSitText';
import { askForPushOnce } from '@/utils/push/push';

import { colors } from '@/theme/colors';
import { fonts } from '@/theme/typography';
import { createTripStyles as form } from '@/styles/trips/createTripStyles';
import { sitStyles as styles } from '@/styles/trips/sitStyles';

import type { PetSpecies, SitStatus } from '@/types/trip';
import { LoadingDots } from '@/components/ui/loading';

const STATUS: Record<SitStatus, { label: string }> = {
  confirmed: { label: 'Confirmed' },
  applied: { label: 'Applied' },
  declined: { label: 'Declined' },
};

const SPECIES: PetSpecies[] = ['dog', 'cat', 'other'];
const SPECIES_ICON = { dog: Dog, cat: Cat, other: PawPrint };

function sitName(place: string) {
  const first = place.split(',')[0]?.trim();
  return first ? `${first} house-sit` : '';
}

export default function AddHousesitScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const pickWho = !id || id === 'new';
  const { data: circles = [] } = useCircles();
  const { data: me } = useMe();
  const queryClient = useQueryClient();

  const [shots, setShots] = useState<string[]>([]);
  const [keepShots, setKeepShots] = useState(true);
  const [reading, setReading] = useState(false);
  const [filled, setFilled] = useState<Set<string>>(new Set());

  const [place, setPlace] = useState('');
  const [latitude, setLatitude] = useState('');
  const [longitude, setLongitude] = useState('');
  const [when, setWhen] = useState<SitWhenValue>(() => {
    const start = new Date();
    return { start, end: start, arrival: null, departure: null };
  });
  const [parent, setParent] = useState('');
  const [pets, setPets] = useState<PetGuess[]>([]);
  const [status, setStatus] = useState<SitStatus>('confirmed');
  const [link, setLink] = useState('');
  const [typedName, setTypedName] = useState('');
  const [people, setPeople] = useState<number[]>([]);
  const [saving, setSaving] = useState(false);

  // Sits are for the two of you: start on the other person in your couple
  // circle (or your smallest shared circle).
  // Only once: after that, tapping someone off keeps them off (Phillip, Dec 10)
  const prefilled = useRef(false);
  useEffect(() => {
    if (prefilled.current || !pickWho || !me || !circles.length) return;
    prefilled.current = true;
    const pair =
      circles.find((c) => c.circle_type === 'couple' && !c.is_archived && (c.people?.length ?? 0) === 2) ??
      circles.find((c) => c.circle_type !== 'solo' && !c.is_archived && (c.people?.length ?? 0) === 2);
    const other = pair?.people?.find((p) => p.id !== me.id);
    if (other) setPeople([other.id]);
  }, [pickWho, circles, me]);

  const name = typedName.trim() || sitName(place);

  async function pickScreenshots() {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: true,
      selectionLimit: 6,
      quality: 1,
    });
    if (result.canceled || !result.assets?.length) return;
    const uris = result.assets.map((a) => a.uri);
    setShots((old) => [...old, ...uris]);
    setReading(true);
    try {
      const screens: string[][] = [];
      for (const uri of uris) screens.push(await extractTextFromImage(uri));
      const g = readSitText(screens, when.start.getFullYear());
      const got = new Set<string>();
      if (g.place) {
        setPlace(g.place);
        got.add('place');
        // Find the map spot quietly, so weather and the map just work.
        try {
          const hit = (await searchPlaces(g.place))[0];
          if (hit) {
            setLatitude(String(hit.latitude.toFixed(6)));
            setLongitude(String(hit.longitude.toFixed(6)));
          }
        } catch {}
      }
      if (g.startDate || g.endDate || g.arrivalTime || g.departureTime) {
        setWhen((w) => {
          const start = g.startDate ? parseISO(g.startDate) : w.start;
          const end = g.endDate ? parseISO(g.endDate) : start > w.end ? start : w.end;
          return {
            start,
            end,
            arrival: g.arrivalTime ?? w.arrival,
            departure: g.departureTime ?? w.departure,
          };
        });
        got.add('when');
      }
      if (g.petParent) {
        setParent(g.petParent);
        got.add('parent');
      }
      if (g.pets.length) {
        setPets((old) => [...old, ...g.pets.filter((p) => !old.some((o) => o.name === p.name))]);
        got.add('pets');
      }
      if (g.status) setStatus(g.status);
      setFilled(got);
      if (!got.size) {
        Alert.alert('Nothing found', 'Couldn’t read the sit from those screenshots. You can type it in.');
      }
    } catch {
      Alert.alert('Couldn’t read them', 'Something went wrong reading the screenshots. You can type the details in.');
    } finally {
      setReading(false);
    }
  }

  function setPet(i: number, change: Partial<PetGuess>) {
    setPets((old) => old.map((p, j) => (j === i ? { ...p, ...change } : p)));
  }

  async function save() {
    if (!name) {
      Alert.alert('Where is it?', 'Add the town or give the sit a name.');
      return;
    }
    setSaving(true);
    try {
      let circle = Number(id);
      let inviteIds: number[] = [];
      if (pickWho) {
        const shared = circleForPeople(circles, people, me?.id);
        if (shared) circle = shared;
        else {
          circle = (await getJustMeCircle()).id;
          queryClient.invalidateQueries({ queryKey: ['circles'] });
        }
        inviteIds = people;
      }
      const trip = await createTrip({
        circle,
        kind: 'housesit',
        title: name,
        description: '',
        start_date: format(when.start, 'yyyy-MM-dd'),
        end_date: format(when.end, 'yyyy-MM-dd'),
        arrival_time: when.arrival,
        departure_time: when.departure,
        destination_name: place,
        latitude: latitude || undefined,
        longitude: longitude || undefined,
        pet_parent_name: parent.trim(),
        sit_link: /^https?:\/\//.test(link.trim()) ? link.trim() : '',
        sit_status: status,
        ...(inviteIds.length ? { invite_ids: inviteIds } : {}),
      });
      const named = pets.filter((p) => p.name.trim());
      for (let i = 0; i < named.length; i++) {
        await addPet(trip.id, { ...named[i], name: named[i].name.trim(), order: i });
      }
      if (keepShots) {
        for (let i = 0; i < shots.length; i++) await addSitPhoto(trip.id, shots[i], i);
      }
      queryClient.invalidateQueries({ queryKey: ['trips'] });
      queryClient.invalidateQueries({ queryKey: ['sit-plan'] });
      router.replace({
        pathname: '/circles/[id]/trips/[tripId]',
        params: { id: String(circle), tripId: String(trip.id) },
      });
      setTimeout(() => askForPushOnce().catch(() => {}), 800);
    } catch (error: any) {
      console.error('Create sit error:', error.response?.data || error);
      Alert.alert('Couldn’t save the sit', 'Please try again.');
    } finally {
      setSaving(false);
    }
  }

  const label = (text: string) => (
    <AppText variant="caption" style={form.label}>{text}</AppText>
  );

  return (
    <AppScreen padded={false}>
      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 56, paddingBottom: 60 }}
        keyboardShouldPersistTaps="handled"
      >
        <Pressable
          accessibilityRole="button"
          onPress={() => router.back()}
          hitSlop={10}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start' }}
        >
          <X size={18} color={colors.textMuted} />
          <AppText style={{ fontSize: 15, color: colors.textMuted }}>Cancel</AppText>
        </Pressable>
        <AppText style={{ fontSize: 32, lineHeight: 40, fontFamily: fonts.bold, color: colors.text, marginTop: 10, marginBottom: 18 }}>
          Add a house-sit
        </AppText>

        <Pressable accessibilityRole="button" style={styles.shotsButton} onPress={pickScreenshots} disabled={reading}>
          {reading ? <ActivityIndicator color={colors.primary} /> : <ScanText size={26} color={colors.primary} />}
          <View style={{ flex: 1 }}>
            <AppText style={styles.shotsTitle}>
              {reading ? 'Reading your screenshots…' : shots.length ? 'Add more screenshots' : 'Fill it in from screenshots'}
            </AppText>
            <AppText style={styles.shotsText}>
              The sit page and “Meet the pets” from TrustedHousesitters. Read on your phone.
            </AppText>
          </View>
        </Pressable>

        {shots.length > 0 && (
          <>
            <View style={styles.shots}>
              {shots.map((uri) => (
                <Image key={uri} source={{ uri }} style={styles.shot} contentFit="cover" />
              ))}
            </View>
            <View style={styles.keepRow}>
              <AppText style={{ fontSize: 15, color: colors.text }}>Keep screenshots on the sit</AppText>
              <Switch value={keepShots} onValueChange={setKeepShots} trackColor={{ true: colors.primary }} />
            </View>
          </>
        )}

        <View style={form.field}>
          {label('Status')}
          <Chips options={STATUS} value={status} onChange={setStatus} />
        </View>

        <LocationSearch
          locationName={place}
          latitude={latitude}
          longitude={longitude}
          onChangeLocationName={setPlace}
          onChangeLatitude={setLatitude}
          onChangeLongitude={setLongitude}
          containerStyle={form.field}
          inputStyle={[form.input, filled.has('place') && styles.filled]}
          labelStyle={form.label}
          label="Where?"
          placeholder="Seattle, WA"
        />

        <View style={form.field}>
          {label('When')}
          <SitWhen value={when} onChange={setWhen} />
        </View>

        <View style={form.field}>
          {label('Pet parent')}
          <TextInput
            value={parent}
            onChangeText={setParent}
            placeholder="Their first name"
            placeholderTextColor={colors.textSubtle}
            style={[form.input, filled.has('parent') && styles.filled]}
          />
        </View>

        <View style={form.field}>
          {label('Pets')}
          {pets.map((pet, i) => {
            const Icon = SPECIES_ICON[pet.species];
            return (
              <View key={i} style={styles.petEditRow}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`${pet.name || 'Pet'} is a ${pet.species}. Change`}
                  style={styles.speciesChip}
                  onPress={() => setPet(i, { species: SPECIES[(SPECIES.indexOf(pet.species) + 1) % 3] })}
                >
                  <Icon size={20} color={colors.primary} />
                </Pressable>
                <View style={{ flex: 1, minWidth: 0, gap: 6 }}>
                  <TextInput
                    value={pet.name}
                    onChangeText={(v) => setPet(i, { name: v })}
                    placeholder="Name"
                    placeholderTextColor={colors.textSubtle}
                    style={[form.input, { width: '100%' }, filled.has('pets') && styles.filled]}
                  />
                  <TextInput
                    value={pet.details}
                    onChangeText={(v) => setPet(i, { details: v })}
                    placeholder="Breed, age (optional)"
                    placeholderTextColor={colors.textSubtle}
                    style={[form.input, { width: '100%', paddingVertical: 9, fontSize: 14 }]}
                  />
                </View>
                <Pressable accessibilityRole="button" accessibilityLabel="Remove pet" hitSlop={8} onPress={() => setPets((old) => old.filter((_, j) => j !== i))}>
                  <Trash2 size={18} color={colors.textSubtle} />
                </Pressable>
              </View>
            );
          })}
          <Pressable
            accessibilityRole="button"
            onPress={() => setPets((old) => [...old, { name: '', species: 'dog', details: '' }])}
            style={{ paddingVertical: 6 }}
          >
            <AppText style={styles.link}>+ Add a pet</AppText>
          </Pressable>
        </View>

        {pickWho && (
          <View style={{ marginBottom: 18 }}>
            {label('Who’s with you?')}
            <PeoplePicker circles={circles} meId={me?.id} selected={people} onChange={setPeople} />
          </View>
        )}

        <View style={form.field}>
          {label('Listing link (optional)')}
          <TextInput
            value={link}
            onChangeText={setLink}
            placeholder="trustedhousesitters.com/…"
            placeholderTextColor={colors.textSubtle}
            autoCapitalize="none"
            keyboardType="url"
            style={form.input}
          />
        </View>

        <View style={form.field}>
          {label('Name')}
          <TextInput
            value={typedName}
            onChangeText={setTypedName}
            placeholder={sitName(place) || 'Seattle house-sit'}
            placeholderTextColor={colors.textSubtle}
            style={form.input}
          />
        </View>

        <Pressable
          accessibilityRole="button"
          disabled={saving || reading}
          onPress={save}
          style={{ marginTop: 12, overflow: 'hidden', borderRadius: 999, paddingVertical: 16, alignItems: 'center' }}
        >
          <SunsetFill />
          {saving ? (
            <LoadingDots />
          ) : (
            <AppText style={{ fontSize: 16, fontFamily: fonts.bold, color: colors.textInverse }}>Save the sit</AppText>
          )}
        </Pressable>
      </ScrollView>
    </AppScreen>
  );
}
