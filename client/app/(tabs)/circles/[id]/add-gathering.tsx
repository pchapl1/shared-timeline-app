// Plan a gathering (Friendsgiving, a birthday): when, where, who's invited
// from the circle, and guests from outside it.

import { useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, TextInput, View } from 'react-native';

import { router, useLocalSearchParams } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';
import { Check, ChevronLeft, MapPin, Search, X } from 'lucide-react-native';
import DateTimePickerModal from 'react-native-modal-datetime-picker';

import { AppButton } from '@/components/ui/AppButton';
import { AppText } from '@/components/ui/AppText';
import { personColor } from '@/components/trips/IdeaBits';
import { useCircle } from '@/hooks/circles/useCircle';
import { useCircles } from '@/hooks/circles/useCircles';
import { useCreateTrip } from '@/hooks/trips/useCreateTrip';
import { inviteToTrip } from '@/services/trips';
import { colors } from '@/theme/colors';
import { addGatheringStyles as styles } from '@/styles/trips/addGatheringStyles';
import { ideaStyles } from '@/styles/trips/ideaStyles';
import { searchPlaces, type ApplePlace } from '../../../../modules/apple-places';

export default function AddGatheringScreen() {
  const { id: routeId } = useLocalSearchParams<{ id?: string }>();
  // From the bottom + there's no circle yet: say what it is first, then pick
  // who it's with at "Who's invited" (Phillip's pick, Dec 9: what first, who last).
  const fromPlus = !routeId || !/^\d+$/.test(routeId);
  const { data: allCircles = [] } = useCircles();
  const groupCircles = allCircles.filter((c) => c.circle_type !== 'solo' && !c.is_archived);
  const [pickedId, setPickedId] = useState<number | null>(null);
  const circleId = fromPlus ? (pickedId ?? groupCircles[0]?.id ?? 0) : Number(routeId);
  const id = String(circleId);
  const { data: circle } = useCircle(circleId ? id : undefined);
  const createTrip = useCreateTrip(circleId);
  const queryClient = useQueryClient();

  const [title, setTitle] = useState('');
  const [date, setDate] = useState<Date | null>(null);
  const [time, setTime] = useState<Date | null>(null);
  const [picker, setPicker] = useState<'date' | 'time' | null>(null);

  const [placeQuery, setPlaceQuery] = useState('');
  const [placeResults, setPlaceResults] = useState<ApplePlace[]>([]);
  const [searching, setSearching] = useState(false);
  const [place, setPlace] = useState<{ name: string; address: string; latitude?: number; longitude?: number } | null>(null);

  // Everyone in the circle is invited unless unticked.
  const [uninvited, setUninvited] = useState<number[]>([]);
  const [guestName, setGuestName] = useState('');
  const [guests, setGuests] = useState<string[]>([]);
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);

  const members = circle?.members ?? [];

  async function findPlace() {
    if (placeQuery.trim().length < 2) return;
    setSearching(true);
    try {
      setPlaceResults(await searchPlaces(placeQuery));
    } finally {
      setSearching(false);
    }
  }

  function addGuest() {
    const name = guestName.trim().replace(/^@/, '');
    if (!name || guests.includes(name)) return;
    setGuests((current) => [...current, name]);
    setGuestName('');
  }

  async function save() {
    if (!title.trim() || !date) {
      Alert.alert('Almost there', 'Add a name and a date.');
      return;
    }
    if (!circleId) {
      Alert.alert('Pick who it’s with', 'Gatherings belong to a circle. Make one from the Circles tab first.');
      return;
    }
    setSaving(true);
    try {
      const plan = await createTrip.mutateAsync({
        circle: circleId,
        kind: 'gathering',
        title: title.trim(),
        description: note.trim(),
        start_date: format(date, 'yyyy-MM-dd'),
        start_time: time ? format(time, 'HH:mm') : null,
        destination_name: place?.name ?? placeQuery.trim(),
        address: place?.address ?? '',
        latitude: place?.latitude?.toFixed(6),
        longitude: place?.longitude?.toFixed(6),
        invite_ids: members.map((m) => m.user).filter((user) => !uninvited.includes(user)),
      });

      const missing: string[] = [];
      for (const username of guests) {
        await inviteToTrip({ tripId: plan.id, username }).catch(() => missing.push(username));
      }
      queryClient.invalidateQueries({ queryKey: ['trips'] });

      if (missing.length) {
        Alert.alert('Some guests weren’t found', `No one has the username ${missing.join(', ')}.`);
      }
      router.replace({
        pathname: '/circles/[id]/trips/[tripId]',
        params: { id, tripId: String(plan.id) },
      });
    } catch {
      Alert.alert('Error', 'Could not create the gathering.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={() => router.back()}>
            <ChevronLeft size={26} color={colors.text} />
          </Pressable>
          <AppText style={styles.heading}>Plan a gathering</AppText>
        </View>

        <TextInput
          style={styles.titleInput}
          placeholder="Friendsgiving, Sam’s 30th…"
          placeholderTextColor={colors.textSubtle}
          value={title}
          onChangeText={setTitle}
        />

        <AppText style={styles.label}>When</AppText>
        <View style={styles.row}>
          <Pressable style={styles.field} onPress={() => setPicker('date')}>
            <AppText style={date ? styles.fieldText : styles.placeholder}>
              {date ? format(date, 'EEE, MMM d') : 'Pick a date'}
            </AppText>
          </Pressable>
          <Pressable style={styles.field} onPress={() => setPicker('time')}>
            <AppText style={time ? styles.fieldText : styles.placeholder}>
              {time ? format(time, 'h:mm a') : 'Start time'}
            </AppText>
          </Pressable>
        </View>

        <AppText style={styles.label}>Where</AppText>
        {place ? (
          <Pressable style={ideaStyles.picked} onPress={() => setPlace(null)}>
            <MapPin size={20} color={colors.primary} />
            <View style={{ flex: 1 }}>
              <AppText style={ideaStyles.resultName}>{place.name}</AppText>
              {!!place.address && <AppText style={ideaStyles.resultAddress}>{place.address}</AppText>}
            </View>
            <AppText style={ideaStyles.linkButtonText}>Change</AppText>
          </Pressable>
        ) : (
          <>
            <View style={ideaStyles.searchBox}>
              <Search size={18} color={colors.textSubtle} />
              <TextInput
                style={ideaStyles.searchInput}
                placeholder="Someone’s place, a restaurant, a park…"
                placeholderTextColor={colors.textSubtle}
                value={placeQuery}
                onChangeText={setPlaceQuery}
                onSubmitEditing={findPlace}
                returnKeyType="search"
              />
              {searching && <ActivityIndicator color={colors.primary} />}
            </View>
            {placeResults.slice(0, 5).map((result, index) => (
              <Pressable
                key={`${result.name}-${index}`}
                style={ideaStyles.result}
                onPress={() =>
                  setPlace({
                    name: result.name,
                    address: result.address,
                    latitude: result.latitude,
                    longitude: result.longitude,
                  })
                }
              >
                <MapPin size={18} color={colors.primary} />
                <View style={{ flex: 1 }}>
                  <AppText style={ideaStyles.resultName}>{result.name}</AppText>
                  <AppText style={ideaStyles.resultAddress}>{result.address}</AppText>
                </View>
              </Pressable>
            ))}
            {!!placeQuery.trim() && !placeResults.length && (
              <AppText style={styles.hint}>
                Press search to look it up, or just leave it as typed (like “Jess’s place”).
              </AppText>
            )}
          </>
        )}

        {fromPlus && groupCircles.length > 1 && (
          <>
            <AppText style={styles.label}>Who’s it with?</AppText>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 4 }}>
              {groupCircles.map((c) => {
                const on = c.id === circleId;
                return (
                  <Pressable
                    key={c.id}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: on }}
                    onPress={() => {
                      setPickedId(c.id);
                      setUninvited([]);
                    }}
                    style={{
                      paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, borderWidth: 1,
                      borderColor: on ? colors.primary : colors.border, backgroundColor: on ? colors.primary : 'transparent',
                    }}
                  >
                    <AppText style={{ fontSize: 14, lineHeight: 20, color: on ? colors.textInverse : colors.textMuted }}>{c.name}</AppText>
                  </Pressable>
                );
              })}
            </View>
          </>
        )}
        {fromPlus && !groupCircles.length && (
          <AppText style={styles.hint}>Gatherings are for a circle. Make one from the Circles tab first, or add guests below.</AppText>
        )}

        <AppText style={styles.label}>Who’s invited from {circle?.name ?? 'the circle'}</AppText>
        {members.map((member) => {
          const invited = !uninvited.includes(member.user);
          return (
            <Pressable
              key={member.user}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: invited }}
              style={styles.person}
              onPress={() =>
                setUninvited((current) =>
                  invited ? [...current, member.user] : current.filter((u) => u !== member.user)
                )
              }
            >
              <View style={[styles.face, { backgroundColor: personColor(member.user) }]}>
                <AppText style={styles.faceText}>{member.username.slice(0, 1).toUpperCase()}</AppText>
              </View>
              <AppText style={[styles.fieldText, { flex: 1 }]}>{member.username}</AppText>
              <View style={[styles.check, invited && styles.checkOn]}>
                {invited && <Check size={14} strokeWidth={3} color={colors.textInverse} />}
              </View>
            </Pressable>
          );
        })}

        <AppText style={styles.label}>Guests from outside the circle</AppText>
        <AppText style={styles.hint}>
          They see just this gathering, not your circle’s memories. They need the app and a username.
        </AppText>
        {guests.map((guest) => (
          <View key={guest} style={styles.person}>
            <View style={[styles.face, { backgroundColor: colors.success }]}>
              <AppText style={styles.faceText}>{guest.slice(0, 1).toUpperCase()}</AppText>
            </View>
            <AppText style={[styles.fieldText, { flex: 1 }]}>{guest} · guest</AppText>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Remove ${guest}`}
              onPress={() => setGuests((current) => current.filter((g) => g !== guest))}
            >
              <X size={18} color={colors.textSubtle} />
            </Pressable>
          </View>
        ))}
        <View style={styles.row}>
          <TextInput
            style={[styles.field, { color: colors.text }]}
            placeholder="Their username"
            placeholderTextColor={colors.textSubtle}
            value={guestName}
            onChangeText={setGuestName}
            onSubmitEditing={addGuest}
            autoCapitalize="none"
            autoCorrect={false}
          />
          <Pressable accessibilityRole="button" style={styles.addGuest} onPress={addGuest}>
            <AppText style={styles.addGuestText}>Add</AppText>
          </Pressable>
        </View>

        <AppText style={styles.label}>Note (optional)</AppText>
        <TextInput
          style={[styles.field, styles.note]}
          placeholder="Potluck! Bring a dish and something to drink."
          placeholderTextColor={colors.textSubtle}
          value={note}
          onChangeText={setNote}
          multiline
        />

        <AppText style={styles.hint}>
          Bringing starts with Mains, Sides, Dessert and Drinks. You can change them after.
        </AppText>

        <AppButton
          title={saving ? 'Creating…' : 'Create gathering'}
          disabled={saving}
          onPress={save}
          style={{ marginTop: 12 }}
        />
      </ScrollView>

      <DateTimePickerModal
        isVisible={picker !== null}
        mode={picker ?? 'date'}
        date={(picker === 'time' ? time : date) ?? new Date()}
        onConfirm={(value) => {
          if (picker === 'time') setTime(value);
          else setDate(value);
          setPicker(null);
        }}
        onCancel={() => setPicker(null)}
      />
    </View>
  );
}
