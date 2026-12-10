// A house-sit's page (Phillip's picks, Dec 8): one calm scroll with the
// countdown header, arrive/leave (tap to change), weather, the pet parent,
// the pets (tap one to crop its photo from a screenshot), the sit's photos,
// your own photos with the pets once it has begun, and short signed notes
// either of you can edit.

import { useState } from 'react';
import { ActivityIndicator, Alert, Linking, Pressable, ScrollView, TextInput, View } from 'react-native';

import { router } from 'expo-router';
import { format, parseISO } from 'date-fns';
import { Photo as Image } from '@/components/ui/Photo';
import * as ImagePicker from 'expo-image-picker';
import { Camera, Cat, Dog, ExternalLink, ImagePlus, PawPrint, Plus } from 'lucide-react-native';

import { AppText } from '@/components/ui/AppText';
import { SunsetFill } from '@/components/ui/SunsetFill';
import { MemoryCard } from '@/components/memories/MemoryCard';
import { TripHeader } from '@/components/trips/TripHeader';
import { showAddMenu } from '@/utils/ui/addMenu';
import { Sheet } from '@/components/trips/TripAddSheets';
import { SitWhen, type SitWhenValue } from '@/components/trips/housesit/SitWhen';
import { SitHikes } from '@/components/trips/housesit/SitHikes';
import { IdeaFormSheet } from '@/components/trips/IdeaFormSheet';
import { useCreateTripIdea } from '@/hooks/trips/useTripPlanning';
import { shortTime } from '@/components/trips/ScheduleSheet';
import { TripWeatherCard } from '@/components/weather/TripWeatherCard';
import { usePlanWeather } from '@/hooks/weather/useWeather';
import { useUpdateTrip } from '@/hooks/trips/useUpdateTrip';
import { useSitNoteActions, useSitNotes, useSitPetActions, useSitPhotoActions } from '@/hooks/trips/useSits';
import { useMe } from '@/hooks/me/useMe';

import { colors, personTints } from '@/theme/colors';
import { tripPageStyles as page } from '@/styles/trips/tripPageStyles';
import { sitStyles as styles, sitStatusColors } from '@/styles/trips/sitStyles';
import { getAbsoluteImageUrl } from '@/utils/images/images';
import { formatTripDates, tripPhase } from '@/utils/trips/tripDates';

import type { Memory } from '@/types/memory';
import type { PetSpecies, Trip, TripNote, TripPet } from '@/types/trip';
import { LoadingDots } from '@/components/ui/loading';

const SPECIES_ICON: Record<PetSpecies, typeof Dog> = { dog: Dog, cat: Cat, other: PawPrint };

type Props = {
  trip: Trip;
  circleId: number;
  memories: Memory[];
  onBack: () => void;
  onMore: () => void;
  onAddPhotos: () => void;
};

const hhmm = (t?: string | null) => (t ? t.slice(0, 5) : null);

export function HousesitPage({ trip, circleId, memories, onBack, onMore, onAddPhotos }: Props) {
  const { data: weather } = usePlanWeather(trip.id);
  const update = useUpdateTrip(circleId, trip.id);
  const pets = useSitPetActions(trip.id);
  const photos = useSitPhotoActions(trip.id);
  const { data: notes = [] } = useSitNotes(trip.id);
  const noteActions = useSitNoteActions(trip.id);
  const { data: me } = useMe();
  const createIdea = useCreateTripIdea(trip.id);
  const [addingHike, setAddingHike] = useState(false);
  const near =
    trip.latitude != null && trip.longitude != null
      ? { latitude: Number(trip.latitude), longitude: Number(trip.longitude) }
      : null;

  const [editingWhen, setEditingWhen] = useState<SitWhenValue | null>(null);
  const [draft, setDraft] = useState('');
  const [editingNote, setEditingNote] = useState<TripNote | null>(null);

  const phase = tripPhase(trip);
  const status = trip.sit_status || 'confirmed';
  const sitPets = trip.pets ?? [];
  const sitPhotos = trip.sit_photos ?? [];
  const end = trip.end_date ?? trip.start_date;
  const cover =
    sitPets.find((p) => p.photo)?.photo ?? sitPhotos[0]?.image ?? null;
  const st = sitStatusColors(status);

  function openWhen() {
    setEditingWhen({
      start: parseISO(trip.start_date),
      end: parseISO(end),
      arrival: hhmm(trip.arrival_time),
      departure: hhmm(trip.departure_time),
    });
  }

  function saveWhen() {
    if (!editingWhen) return;
    update.mutate(
      {
        start_date: format(editingWhen.start, 'yyyy-MM-dd'),
        end_date: format(editingWhen.end, 'yyyy-MM-dd'),
        arrival_time: editingWhen.arrival,
        departure_time: editingWhen.departure,
      },
      {
        onSuccess: () => setEditingWhen(null),
        onError: () => Alert.alert('Couldn’t save', 'Please try again.'),
      }
    );
  }

  function setStatus(next: 'applied' | 'confirmed' | 'declined') {
    update.mutate({ sit_status: next });
  }

  async function pickImages(multiple: boolean, square = false) {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: multiple,
      allowsEditing: square,
      aspect: square ? [1, 1] : undefined,
      quality: 0.85,
    });
    if (result.canceled) return [];
    return result.assets.map((a) => a.uri);
  }

  async function setPetPhoto(pet: TripPet) {
    // A screenshot works: crop the pet's face out of it.
    const [uri] = await pickImages(false, true);
    if (uri) pets.update.mutate({ id: pet.id, photoUri: uri });
  }

  function petOptions(pet: TripPet) {
    Alert.alert(pet.name, pet.details || undefined, [
      { text: pet.photo ? 'Change photo' : 'Set a photo', onPress: () => setPetPhoto(pet) },
      {
        text: 'Rename',
        onPress: () =>
          Alert.prompt('Rename', undefined, (name) => name?.trim() && pets.update.mutate({ id: pet.id, name: name.trim() }), 'plain-text', pet.name),
      },
      {
        text: 'Breed and age',
        onPress: () =>
          Alert.prompt('Breed and age', 'Like “Pointer · 8 years old”', (details) => pets.update.mutate({ id: pet.id, details: details?.trim() ?? '' }), 'plain-text', pet.details),
      },
      { text: 'Remove', style: 'destructive', onPress: () => pets.remove.mutate(pet.id) },
      { text: 'Cancel', style: 'cancel' },
    ]);
  }

  function addPet() {
    Alert.prompt('Add a pet', 'Their name', (name) => {
      if (name?.trim()) pets.add.mutate({ name: name.trim(), species: 'dog', order: sitPets.length });
    });
  }

  async function addSitPhotos() {
    const uris = await pickImages(true);
    if (uris.length) photos.add.mutate(uris, { onError: () => Alert.alert('Couldn’t upload', 'Please try again.') });
  }

  function photoOptions(id: number) {
    Alert.alert('Photo', undefined, [
      { text: 'Remove from the sit', style: 'destructive', onPress: () => photos.remove.mutate(id) },
      { text: 'Cancel', style: 'cancel' },
    ]);
  }

  function addOurPhotos() {
    router.push({ pathname: '/circles/[id]/import-photos', params: { id: String(circleId), tripId: String(trip.id) } });
  }

  function sendNote() {
    const text = draft.trim();
    if (!text) return;
    if (editingNote) {
      noteActions.update.mutate({ id: editingNote.id, text }, { onSuccess: () => { setDraft(''); setEditingNote(null); } });
    } else {
      noteActions.add.mutate(text, { onSuccess: () => setDraft('') });
    }
  }

  function noteOptions(note: TripNote) {
    Alert.alert('Note', note.text.slice(0, 80), [
      { text: 'Edit', onPress: () => { setEditingNote(note); setDraft(note.text); } },
      { text: 'Delete', style: 'destructive', onPress: () => noteActions.remove.mutate(note.id) },
      { text: 'Cancel', style: 'cancel' },
    ]);
  }

  const faceColor = (userId: number) => personTints[userId % personTints.length];
  const ago = (iso: string) => format(parseISO(iso), 'MMM d, h:mm a');

  return (
    <View style={page.screen}>
      <ScrollView contentContainerStyle={page.scrollContent} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <TripHeader
          trip={trip}
          onBack={onBack}
          onMore={onMore}
          onAdd={() =>
            showAddMenu(`Add to ${trip.title}`, [
              { label: 'Photos with the pets', onPress: onAddPhotos },
              { label: 'A hike', onPress: () => setAddingHike(true) },
            ])
          }
          pills={status !== 'confirmed' ? [st.label, formatTripDates(trip)] : undefined}
          fallbackPhoto={cover ? getAbsoluteImageUrl(cover) : null}
        />

        {status !== 'confirmed' && (
          <View style={styles.statusBar}>
            <AppText style={styles.statusText}>
              {status === 'applied'
                ? 'You’ve applied for this sit. It shows in the planner until you hear back.'
                : 'This one didn’t work out. It stays in your list for reference.'}
            </AppText>
            <View style={styles.statusButtons}>
              {status === 'applied' ? (
                <>
                  <Pressable accessibilityRole="button" style={[styles.smallButton, styles.smallButtonPrimary]} onPress={() => setStatus('confirmed')}>
                    <AppText style={[styles.smallButtonText, styles.smallButtonPrimaryText]}>It’s confirmed</AppText>
                  </Pressable>
                  <Pressable accessibilityRole="button" style={styles.smallButton} onPress={() => setStatus('declined')}>
                    <AppText style={styles.smallButtonText}>Not this time</AppText>
                  </Pressable>
                </>
              ) : (
                <Pressable accessibilityRole="button" style={styles.smallButton} onPress={() => setStatus('applied')}>
                  <AppText style={styles.smallButtonText}>Back to applied</AppText>
                </Pressable>
              )}
            </View>
          </View>
        )}

        <Pressable accessibilityRole="button" accessibilityLabel="Change arrival and departure" style={styles.card} onPress={openWhen}>
          <View style={styles.dates}>
            {[
              ['Arrive', trip.start_date, trip.arrival_time],
              ['Leave', end, trip.departure_time],
            ].map(([label, day, time]) => (
              <View key={label as string} style={styles.dateCol}>
                <AppText style={styles.dateLabel}>{label}</AppText>
                <AppText style={styles.dateDay}>{format(parseISO(day as string), 'EEE MMM d')}</AppText>
                <AppText style={[styles.dateTime, !time && styles.dateTimeOpen]}>
                  {shortTime(hhmm(time as string | null)) ?? 'Time to be agreed'}
                </AppText>
              </View>
            ))}
          </View>
          <AppText style={styles.editHint}>Tap to change. You’ll both see it.</AppText>
        </Pressable>

        <TripWeatherCard weather={weather} style={{ marginHorizontal: 20, marginTop: 14 }} />

        {status !== 'declined' && (
          <SitHikes trip={trip} circleId={circleId} live={phase === 'during'} onAdd={() => setAddingHike(true)} />
        )}

        {(trip.pet_parent_name || trip.sit_link) ? (
          <View style={styles.card}>
            <AppText style={styles.cardTitle}>Pet parent</AppText>
            <View style={styles.rowBetween}>
              <View style={styles.parentRow}>
                <View style={styles.parentAvatar}>
                  <AppText style={styles.parentInitial}>{(trip.pet_parent_name || '?').slice(0, 1).toUpperCase()}</AppText>
                </View>
                <AppText style={styles.parentName}>{trip.pet_parent_name || 'Not added'}</AppText>
              </View>
              {trip.sit_link ? (
                <Pressable accessibilityRole="link" hitSlop={8} onPress={() => Linking.openURL(trip.sit_link!)} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                  <AppText style={styles.link}>Open listing</AppText>
                  <ExternalLink size={14} color={colors.primary} />
                </Pressable>
              ) : null}
            </View>
          </View>
        ) : null}

        <View style={styles.card}>
          <AppText style={styles.cardTitle}>Pets · tap one to set its photo</AppText>
          <View style={styles.pets}>
            {sitPets.map((pet) => {
              const Icon = SPECIES_ICON[pet.species] ?? PawPrint;
              const photo = getAbsoluteImageUrl(pet.photo);
              return (
                <Pressable key={pet.id} accessibilityRole="button" accessibilityLabel={pet.name} style={styles.pet} onPress={() => petOptions(pet)}>
                  <View style={styles.petFace}>
                    {photo ? <Image source={{ uri: photo }} style={styles.petImage} contentFit="cover" /> : <Icon size={28} color={colors.primary} />}
                  </View>
                  <AppText style={styles.petName} numberOfLines={1}>{pet.name}</AppText>
                  {pet.details ? <AppText style={styles.petDetails} numberOfLines={2}>{pet.details}</AppText> : null}
                </Pressable>
              );
            })}
            <Pressable accessibilityRole="button" accessibilityLabel="Add a pet" style={styles.pet} onPress={addPet}>
              <View style={[styles.petFace, styles.petAdd]}>
                <Plus size={24} color={colors.textMuted} />
              </View>
              <AppText style={[styles.petName, { color: colors.textMuted }]}>Add</AppText>
            </Pressable>
          </View>
        </View>

        <View style={styles.card}>
          <AppText style={styles.cardTitle}>Sit photos</AppText>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.photoStrip}>
            <Pressable accessibilityRole="button" style={styles.photoAdd} onPress={addSitPhotos} disabled={photos.add.isPending}>
              {photos.add.isPending ? <ActivityIndicator color={colors.primary} /> : <ImagePlus size={22} color={colors.textMuted} />}
              <AppText style={styles.photoAddText}>Listing photos{'\n'}or screenshots</AppText>
            </Pressable>
            {sitPhotos.map((p) => (
              <Pressable key={p.id} accessibilityRole="imagebutton" style={styles.photo} onLongPress={() => photoOptions(p.id)}>
                <Image source={{ uri: getAbsoluteImageUrl(p.image) ?? undefined }} style={{ width: '100%', height: '100%' }} contentFit="cover" />
              </Pressable>
            ))}
          </ScrollView>
        </View>

        <View style={styles.card}>
          <View style={styles.rowBetween}>
            <AppText style={[styles.cardTitle, { marginBottom: 0 }]}>Our photos</AppText>
            <Pressable accessibilityRole="button" style={[page.addButton, { marginLeft: 0 }]} onPress={addOurPhotos}>
              <SunsetFill />
              <Camera size={14} color={colors.textInverse} />
              <AppText style={page.addButtonText}> Add photos</AppText>
            </Pressable>
          </View>
          {memories.length === 0 ? (
            <AppText style={[styles.hint, { marginTop: 10 }]}>
              {phase === 'upcoming'
                ? 'Once the sit starts, add photos of you two with the pets. They become memories on this sit’s chapter.'
                : 'Add photos of you two with the pets. They become memories on this sit’s chapter.'}
            </AppText>
          ) : (
            <View style={{ marginTop: 12, gap: 12 }}>
              {memories.map((memory) => (
                <MemoryCard
                  key={memory.id}
                  memory={memory}
                  onPress={() =>
                    router.push({
                      pathname: '/circles/[id]/memories/[memoryId]',
                      params: { id: String(circleId), memoryId: String(memory.id) },
                    })
                  }
                />
              ))}
            </View>
          )}
        </View>

        <View style={styles.card}>
          <AppText style={styles.cardTitle}>Notes</AppText>
          {notes.length === 0 && (
            <AppText style={styles.hint}>Lockbox codes, walk rules, which cat hides. Either of you can add or edit.</AppText>
          )}
          {notes.map((note, i) => (
            <Pressable key={note.id} accessibilityRole="button" style={[styles.note, i === 0 && styles.noteFirst]} onLongPress={() => noteOptions(note)} onPress={() => noteOptions(note)}>
              <View style={[styles.noteFace, { backgroundColor: faceColor(note.user) }]}>
                <AppText style={styles.noteFaceText}>{note.username.slice(0, 1).toUpperCase()}</AppText>
              </View>
              <View style={{ flex: 1 }}>
                <AppText style={styles.noteText}>{note.text}</AppText>
                <AppText style={styles.noteMeta}>
                  {note.user === me?.id ? 'You' : note.username} · {ago(note.created_at)}
                  {note.edited_by_username ? ` · edited by ${note.edited_by === me?.id ? 'you' : note.edited_by_username}` : ''}
                </AppText>
              </View>
            </Pressable>
          ))}
          <View style={styles.noteInputRow}>
            <TextInput
              value={draft}
              onChangeText={setDraft}
              placeholder={editingNote ? 'Edit the note' : 'Add a note'}
              placeholderTextColor={colors.textSubtle}
              multiline
              style={styles.noteInput}
            />
            <Pressable accessibilityRole="button" style={styles.noteSend} onPress={sendNote}>
              <AppText style={styles.noteSendText}>{editingNote ? 'Save' : 'Add'}</AppText>
            </Pressable>
          </View>
          {editingNote ? (
            <Pressable accessibilityRole="button" onPress={() => { setEditingNote(null); setDraft(''); }} style={{ marginTop: 8 }}>
              <AppText style={styles.hint}>Cancel editing</AppText>
            </Pressable>
          ) : null}
        </View>
      </ScrollView>

      <IdeaFormSheet
        visible={addingHike}
        near={near}
        placeLabel={trip.destination_name || trip.title}
        defaultCategory="hike"
        saving={createIdea.isPending}
        onClose={() => setAddingHike(false)}
        onSave={(fields) =>
          createIdea.mutate(
            { ...fields, trip: trip.id },
            {
              onSuccess: () => setAddingHike(false),
              onError: () => Alert.alert('Error', 'Could not save the hike.'),
            }
          )
        }
      />

      <Sheet visible={!!editingWhen} title="Arrival and departure" onClose={() => setEditingWhen(null)}>
        {editingWhen && <SitWhen value={editingWhen} onChange={setEditingWhen} />}
        <Pressable
          accessibilityRole="button"
          disabled={update.isPending}
          onPress={saveWhen}
          style={{ marginTop: 8, overflow: 'hidden', borderRadius: 999, paddingVertical: 14, alignItems: 'center' }}
        >
          <SunsetFill />
          {update.isPending ? <LoadingDots /> : <AppText style={[page.addButtonText, { fontSize: 16 }]}>Save</AppText>}
        </Pressable>
      </Sheet>
    </View>
  );
}
