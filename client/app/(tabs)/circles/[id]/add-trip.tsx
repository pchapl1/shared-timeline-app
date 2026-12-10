// Plan a trip on one screen (Phillip's pick, Dec 8): where, when, who's
// going (by face), and a name that fills itself in from the place. The
// story and everything else can be added on the trip page later.

import { useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';
import { ImagePlus, X } from 'lucide-react-native';

import { AppScreen } from '@/components/ui/layout/AppScreen';
import { AppText } from '@/components/ui/AppText';
import { SunsetFill } from '@/components/ui/SunsetFill';
import { LocationSearch } from '@/components/search/LocationSearch';
import { CreateTripDatesStep } from '@/components/trips/create/CreateTripDatesStep';
import { PeoplePicker, circleForPeople } from '@/components/trips/create/PeoplePicker';
import { TripVisaCard } from '@/components/travel/TripVisaCard';

import { useCreateTrip } from '@/hooks/trips/useCreateTrip';
import { useCircles } from '@/hooks/circles/useCircles';
import { useMe } from '@/hooks/me/useMe';
import { getJustMeCircle } from '@/services/circles';
import { askForPushOnce } from '@/utils/push/push';

import { colors } from '@/theme/colors';
import { fonts } from '@/theme/typography';
import { createTripStyles as styles } from '@/styles/trips/createTripStyles';
import { LoadingDots } from '@/components/ui/loading';

function autoName(place: string) {
  const first = place.split(',')[0]?.trim();
  return first ? `${first} trip` : '';
}

export default function AddTripScreen() {
  // "Plan a trip" from a One day item opens this with the place filled in.
  const prefill = useLocalSearchParams<{
    id: string;
    title?: string;
    destination?: string;
    latitude?: string;
    longitude?: string;
  }>();
  const { id } = prefill;
  // Opened from + (no circle yet): ask who's going.
  const pickWho = !id || id === 'new';

  const { data: circles = [] } = useCircles();
  const { data: me } = useMe();
  const queryClient = useQueryClient();
  const createTrip = useCreateTrip(pickWho ? 0 : Number(id));

  const [destinationName, setDestinationName] = useState(prefill.destination ?? '');
  const [latitude, setLatitude] = useState(prefill.latitude ?? '');
  const [longitude, setLongitude] = useState(prefill.longitude ?? '');
  const [startDate, setStartDate] = useState(new Date());
  const [endDate, setEndDate] = useState<Date | null>(null);
  const [showStart, setShowStart] = useState(false);
  const [showEnd, setShowEnd] = useState(false);
  const [people, setPeople] = useState<number[]>([]);
  const [typedName, setTypedName] = useState(prefill.title ?? '');
  const [saving, setSaving] = useState(false);

  const name = typedName.trim() || autoName(destinationName);

  async function create() {
    if (!name) {
      Alert.alert('Where to?', 'Pick a place or give the trip a name.');
      return;
    }
    if (endDate && endDate < startDate) {
      Alert.alert('Check the dates', 'The trip can’t end before it starts.');
      return;
    }
    setSaving(true);
    try {
      let circle = Number(id);
      let inviteIds: number[] = [];
      if (pickWho) {
        const shared = circleForPeople(circles, people, me?.id);
        if (shared) {
          circle = shared;
        } else {
          circle = (await getJustMeCircle()).id;
          queryClient.invalidateQueries({ queryKey: ['circles'] });
        }
        inviteIds = people;
      }
      const trip = await createTrip.mutateAsync({
        circle,
        title: name,
        description: '',
        start_date: format(startDate, 'yyyy-MM-dd'),
        end_date: endDate ? format(endDate, 'yyyy-MM-dd') : undefined,
        destination_name: destinationName,
        latitude: latitude || undefined,
        longitude: longitude || undefined,
        ...(inviteIds.length ? { invite_ids: inviteIds } : {}),
      });
      queryClient.invalidateQueries({ queryKey: ['trips'] });
      router.replace({
        pathname: '/circles/[id]/trips/[tripId]',
        params: { id: String(circle), tripId: String(trip.id) },
      });
      // A good moment to ask about push: countdowns for this trip.
      setTimeout(() => askForPushOnce().catch(() => {}), 800);
    } catch (error: any) {
      console.error('Create trip error:', error.response?.data || error);
      Alert.alert('Couldn’t make the trip', 'Please try again.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <AppScreen padded={false}>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 56, paddingBottom: 60 }} keyboardShouldPersistTaps="handled">
        <Pressable accessibilityRole="button" onPress={() => router.back()} hitSlop={10} style={{ flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start' }}>
          <X size={18} color={colors.textMuted} />
          <AppText style={{ fontSize: 15, color: colors.textMuted }}>Cancel</AppText>
        </Pressable>
        <AppText style={{ fontSize: 32, fontFamily: fonts.bold, color: colors.text, marginTop: 10, marginBottom: 18 }}>
          Plan a trip
        </AppText>
        <Pressable
          accessibilityRole="button"
          onPress={() => router.replace({ pathname: '/circles/[id]/import-photos', params: { id: id ?? 'new' } })}
          hitSlop={6}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: -8, marginBottom: 18 }}
        >
          <ImagePlus size={15} color={colors.primary} />
          <AppText style={{ fontSize: 14, fontFamily: fonts.semibold, color: colors.primary }}>Already been? Add a past trip from photos</AppText>
        </Pressable>

        <LocationSearch
          locationName={destinationName}
          latitude={latitude}
          longitude={longitude}
          onChangeLocationName={setDestinationName}
          onChangeLatitude={setLatitude}
          onChangeLongitude={setLongitude}
          containerStyle={styles.field}
          inputStyle={styles.input}
          labelStyle={styles.label}
          label="Where to?"
          placeholder="Search a city or place"
        />

        <CreateTripDatesStep
          startDate={startDate}
          endDate={endDate}
          showStartDatePicker={showStart}
          showEndDatePicker={showEnd}
          setShowStartDatePicker={setShowStart}
          setShowEndDatePicker={setShowEnd}
          setStartDate={setStartDate}
          setEndDate={setEndDate}
        />

        {pickWho && (
          <View style={{ marginTop: 6, marginBottom: 18 }}>
            <AppText variant="caption" style={styles.label}>Who’s going?</AppText>
            <PeoplePicker circles={circles} meId={me?.id} selected={people} onChange={setPeople} />
          </View>
        )}

        <View style={styles.field}>
          <AppText variant="caption" style={styles.label}>Name</AppText>
          <TextInput
            value={typedName}
            onChangeText={setTypedName}
            placeholder={autoName(destinationName) || 'Iceland trip'}
            placeholderTextColor={colors.textSubtle}
            style={styles.input}
          />
        </View>

        {latitude && longitude ? (
          <TripVisaCard
            points={[{ latitude: Number(latitude), longitude: Number(longitude) }]}
            start={format(startDate, 'yyyy-MM-dd')}
            end={endDate ? format(endDate, 'yyyy-MM-dd') : null}
            style={{ marginTop: 6 }}
          />
        ) : null}

        <Pressable
          accessibilityRole="button"
          disabled={saving}
          onPress={create}
          style={{ marginTop: 24, overflow: 'hidden', borderRadius: 999, paddingVertical: 16, alignItems: 'center' }}
        >
          <SunsetFill />
          {saving ? (
            <LoadingDots />
          ) : (
            <AppText style={{ fontSize: 16, fontFamily: fonts.bold, color: colors.textInverse }}>Start planning</AppText>
          )}
        </Pressable>
      </ScrollView>
    </AppScreen>
  );
}
