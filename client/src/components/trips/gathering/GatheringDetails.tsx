// When and where, RSVPs with faces, who's invited, and inviting more people.

import { useState } from 'react';
import { Alert, Pressable, TextInput, View } from 'react-native';

import { router } from 'expo-router';
import { format, parseISO } from 'date-fns';
import { Camera } from 'lucide-react-native';

import { AppText } from '@/components/ui/AppText';
import { IdeaFaces, personColor } from '@/components/trips/IdeaBits';
import { shortTime } from '@/components/trips/ScheduleSheet';
import { useInvite, useRsvp } from '@/hooks/trips/useGathering';
import { colors } from '@/theme/colors';
import { gatheringStyles as styles } from '@/styles/trips/gatheringStyles';
import { ideaStyles } from '@/styles/trips/ideaStyles';
import { openAddress, openDirections } from '@/utils/trips/openPlace';
import { tripPhase } from '@/utils/trips/tripDates';

import type { Rsvp, Trip, TripAttendee } from '@/types/trip';

// A function so the colours follow dark/light mode.
const rsvpOptions = (): { key: Rsvp; label: string; color: string }[] => [
  { key: 'going', label: 'Going', color: colors.success },
  { key: 'maybe', label: 'Maybe', color: colors.warning },
  { key: 'cant', label: 'Can’t', color: colors.danger },
];

const people = (list: TripAttendee[]) => list.map((a) => ({ id: a.user, username: a.username }));

export function GatheringDetails({ trip, circleId }: { trip: Trip; circleId: number }) {
  const rsvp = useRsvp(trip.id);
  const invite = useInvite(trip.id);
  const [username, setUsername] = useState('');

  const attendees = trip.attendees ?? [];
  const past = tripPhase(trip) === 'past';
  const point =
    trip.latitude != null && trip.longitude != null
      ? { latitude: Number(trip.latitude), longitude: Number(trip.longitude) }
      : null;

  function sendInvite() {
    const name = username.trim().replace(/^@/, '');
    if (!name) return;
    invite.mutate(
      { tripId: trip.id, username: name },
      {
        onSuccess: () => setUsername(''),
        onError: () => Alert.alert('Not found', `No one has the username “${name}”.`),
      }
    );
  }

  function addPhotos() {
    router.push({
      pathname: '/circles/[id]/add-memory',
      params: {
        id: String(circleId),
        tripId: String(trip.id),
        title: trip.title,
        date: trip.start_date,
        place: trip.destination_name ?? '',
        latitude: trip.latitude ?? '',
        longitude: trip.longitude ?? '',
      },
    });
  }

  return (
    <View>
      {past && !trip.is_guest && (
        <Pressable accessibilityRole="button" style={styles.banner} onPress={addPhotos}>
          <Camera size={22} color={colors.primary} />
          <View style={{ flex: 1 }}>
            <AppText style={[styles.text, { fontWeight: '700' }]}>Add your {trip.title} photos</AppText>
            <AppText style={styles.muted}>They go into this chapter on your timeline.</AppText>
          </View>
        </Pressable>
      )}

      <View style={styles.card}>
        <AppText style={styles.cardLabel}>When and where</AppText>
        <AppText style={styles.big}>
          {format(parseISO(trip.start_date), 'EEEE, MMM d')}
          {trip.start_time ? ` · ${shortTime(trip.start_time)}` : ''}
        </AppText>
        {!!trip.destination_name && <AppText style={styles.text}>{trip.destination_name}</AppText>}
        {!!trip.address && <AppText style={styles.muted}>{trip.address}</AppText>}
        {(!!point || !!trip.address) && (
          <Pressable
            accessibilityRole="button"
            onPress={() =>
              point ? openDirections(point, trip.destination_name || trip.title, 'drive') : openAddress(trip.address!)
            }
          >
            <AppText style={styles.link}>Directions</AppText>
          </Pressable>
        )}
        {!!trip.description && <AppText style={styles.muted}>{trip.description}</AppText>}
      </View>

      <View style={styles.card}>
        <AppText style={styles.cardLabel}>{past ? 'Who came' : 'Are you coming?'}</AppText>
        {!past && (
          <View style={styles.rsvpRow}>
            {rsvpOptions().map((option) => {
              const on = trip.my_rsvp === option.key;
              return (
                <Pressable
                  key={option.key}
                  accessibilityRole="button"
                  accessibilityState={{ selected: on }}
                  style={[styles.rsvpButton, on && { backgroundColor: option.color }]}
                  onPress={() => rsvp.mutate({ tripId: trip.id, rsvp: option.key })}
                >
                  <AppText style={[styles.rsvpText, on && styles.rsvpTextOn]}>{option.label}</AppText>
                </Pressable>
              );
            })}
          </View>
        )}

        {rsvpOptions().map((option) => {
          const group = attendees.filter((a) => a.rsvp === option.key);
          if (!group.length) return null;
          return (
            <View key={option.key} style={styles.groupRow}>
              <AppText style={[styles.text, { color: option.color, fontWeight: '600' }]}>
                {option.label} · {group.length}
              </AppText>
              <IdeaFaces people={people(group)} size={26} />
            </View>
          );
        })}
        {attendees.some((a) => !a.rsvp) && (
          <View style={styles.groupRow}>
            <AppText style={[styles.text, { color: colors.textSubtle }]}>
              Not answered · {attendees.filter((a) => !a.rsvp).length}
            </AppText>
            <IdeaFaces people={people(attendees.filter((a) => !a.rsvp))} size={26} />
          </View>
        )}
      </View>

      <View style={styles.card}>
        <AppText style={styles.cardLabel}>Invited · {attendees.length}</AppText>
        {attendees.map((a) => (
          <View key={a.user} style={styles.person}>
            <View style={[ideaStyles.face, { width: 30, height: 30, borderRadius: 15, backgroundColor: personColor(a.user) }]}>
              <AppText style={ideaStyles.faceText}>{a.username.slice(0, 1).toUpperCase()}</AppText>
            </View>
            <AppText style={[styles.text, { flex: 1 }]}>
              {a.username}
              {a.user === trip.created_by ? ' · host' : a.role === 'guest' ? ' · guest' : ''}
            </AppText>
            <AppText style={styles.subtle}>
              {a.rsvp ? rsvpOptions().find((o) => o.key === a.rsvp)?.label : ''}
            </AppText>
          </View>
        ))}

        {!trip.is_guest && !past && (
          <>
            <View style={styles.inviteRow}>
              <TextInput
                style={styles.input}
                placeholder="Invite by username"
                placeholderTextColor={colors.textSubtle}
                value={username}
                onChangeText={setUsername}
                onSubmitEditing={sendInvite}
                autoCapitalize="none"
                autoCorrect={false}
              />
              <Pressable accessibilityRole="button" style={styles.smallButton} onPress={sendInvite}>
                <AppText style={styles.smallButtonText}>Invite</AppText>
              </Pressable>
            </View>
            <AppText style={styles.subtle}>
              People outside the circle join as guests and see only this gathering.
            </AppText>
          </>
        )}
      </View>
    </View>
  );
}
