// One trip idea: the place card (directions, website, call), who hearted it,
// comments, scheduling, checking it off (and turning it into a memory),
// and edit/remove for whoever added it.

import { useState } from 'react';
import { Alert, Linking, Pressable, ScrollView, TextInput, View } from 'react-native';

import { router, useLocalSearchParams } from 'expo-router';
import { format, parseISO } from 'date-fns';
import {
  CalendarPlus,
  Check,
  ChevronLeft,
  Globe,
  Heart,
  Link2,
  Navigation,
  Phone,
  SendHorizontal,
} from 'lucide-react-native';
import MapView, { Marker } from 'react-native-maps';

import { AppText } from '@/components/ui/AppText';
import { IdeaFaces, IdeaTags, personColor } from '@/components/trips/IdeaBits';
import { IdeaFormSheet } from '@/components/trips/IdeaFormSheet';
import { HikedSheet, hikeStory } from '@/components/trips/housesit/HikedSheet';
import { useMarkHiked } from '@/hooks/trips/useSits';
import { ScheduleSheet, shortTime } from '@/components/trips/ScheduleSheet';
import { ideaCategories } from '@/components/trips/tripPlanningMeta';
import { useTrip } from '@/hooks/trips/useTrip';
import { useMoveIdeaToSomeday } from '@/hooks/someday/useSomeday';
import { SOMEDAY_NAME } from '@/utils/someday/somedayMeta';
import {
  useAddIdeaComment,
  useDeleteIdeaComment,
  useDeleteTripIdea,
  useIdeaComments,
  useScheduleTripIdea,
  useToggleTripIdeaDone,
  useToggleTripIdeaHeart,
  useTripIdeas,
  useUpdateTripIdea,
} from '@/hooks/trips/useTripPlanning';
import { colors } from '@/theme/colors';
import { ideaPageStyles as styles, ideaStyles } from '@/styles/trips/ideaStyles';
import { ideaPoint } from '@/utils/trips/itinerary';
import { openAddress, openDirections } from '@/utils/trips/openPlace';
import { LoadingScreen } from '@/components/ui/loading';

export default function TripIdeaScreen() {
  const { id, tripId, ideaId } = useLocalSearchParams<{
    id: string;
    tripId: string;
    ideaId: string;
  }>();
  const numericTripId = Number(tripId);
  const numericIdeaId = Number(ideaId);

  const { data: trip } = useTrip(numericTripId);
  const { data: ideas = [] } = useTripIdeas(numericTripId);
  const { data: comments = [] } = useIdeaComments(numericIdeaId);
  const idea = ideas.find((item) => item.id === numericIdeaId);

  const toggleHeart = useToggleTripIdeaHeart(numericTripId);
  const toggleDone = useToggleTripIdeaDone(numericTripId);
  const schedule = useScheduleTripIdea(numericTripId);
  const update = useUpdateTripIdea(numericTripId);
  const remove = useDeleteTripIdea(numericTripId);
  const addComment = useAddIdeaComment(numericTripId, numericIdeaId);
  const deleteComment = useDeleteIdeaComment(numericTripId, numericIdeaId);

  const moveToSomeday = useMoveIdeaToSomeday();
  const markHiked = useMarkHiked(numericTripId);
  const [sheet, setSheet] = useState<'schedule' | 'edit' | 'hiked' | null>(null);
  const [draft, setDraft] = useState('');

  function goBack() {
    if (router.canGoBack()) router.back();
    else router.replace({ pathname: '/circles/[id]/trips/[tripId]', params: { id, tripId } });
  }

  if (!idea || !trip) {
    return (
      <View style={styles.screen}>
        <LoadingScreen variant="page" style={{ paddingHorizontal: 20, paddingTop: 64 }} />
      </View>
    );
  }

  const meta = ideaCategories[idea.category] ?? ideaCategories.other;
  const Icon = meta.icon;
  const point = ideaPoint(idea);
  const done = !!idea.done_at;
  const website = idea.website || '';
  const kicker = [meta.label, idea.place_name].filter(Boolean).join(' · ');

  const isHike = idea.category === 'hike';

  function makeMemory(petIds: number[] = idea!.pets_along ?? []) {
    const hike = isHike
      ? { hikeId: String(idea!.id), story: hikeStory(idea!, trip!.pets ?? [], petIds) }
      : {};
    router.push({
      pathname: '/circles/[id]/add-memory',
      params: {
        id,
        tripId,
        title: idea!.title,
        date: idea!.scheduled_date ?? format(new Date(), 'yyyy-MM-dd'),
        place: [idea!.title, idea!.place_name].filter(Boolean).join(', '),
        latitude: idea!.latitude ?? '',
        longitude: idea!.longitude ?? '',
        ...hike,
      },
    });
  }

  // A hike: who came along, then (maybe) a memory with the stats filled in.
  function saveHike(petIds: number[], memory: boolean) {
    markHiked.mutate(
      { idea: idea!.id, pets: petIds },
      {
        onSuccess: () => {
          setSheet(null);
          if (memory) makeMemory(petIds);
        },
        onError: () => Alert.alert('Error', 'Could not save the hike.'),
      }
    );
  }

  // Didn't get to it? Keep it on the circle's Someday list, hearts and all.
  function saveForLater() {
    moveToSomeday.mutate(idea!.id, {
      onSuccess: () => Alert.alert('Saved', `It's on your ${SOMEDAY_NAME} list now.`),
      onError: () => Alert.alert('Error', 'Could not save it.'),
    });
  }

  function checkOff() {
    if (isHike && !done) {
      setSheet('hiked');
      return;
    }
    toggleDone.mutate(idea!.id, {
      onSuccess: (updated) => {
        if (!updated.done_at) return;
        Alert.alert('Done!', 'Want to save it as a memory? The date and place are filled in.', [
          { text: 'Not now', style: 'cancel' },
          { text: 'Make a memory', onPress: () => makeMemory() },
        ]);
      },
      onError: () => Alert.alert('Error', 'Could not update the idea.'),
    });
  }

  function confirmRemove() {
    Alert.alert('Remove idea', `Remove "${idea!.title}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: () =>
          remove.mutate(idea!.id, {
            onSuccess: goBack,
            onError: () =>
              Alert.alert('Can’t remove this', 'Only the person who added it can remove it.'),
          }),
      },
    ]);
  }

  function sendComment() {
    const text = draft.trim();
    if (!text) return;
    addComment.mutate(
      { idea: idea!.id, text },
      {
        onSuccess: () => setDraft(''),
        onError: () => Alert.alert('Error', 'Could not post the comment.'),
      }
    );
  }

  const scheduledLabel = idea.scheduled_date
    ? [format(parseISO(idea.scheduled_date), 'EEE, MMM d'), shortTime(idea.scheduled_time)]
        .filter(Boolean)
        .join(' at ')
    : null;

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={[styles.hero, { backgroundColor: meta.tint }]}>
          <View style={styles.topRow}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Back"
              style={styles.roundButton}
              onPress={goBack}
            >
              <ChevronLeft size={22} color={colors.onImage} />
            </Pressable>
            <View style={styles.roundButton}>
              <Icon size={20} strokeWidth={1.8} color={colors.onImage} />
            </View>
          </View>

          <AppText style={styles.heroKicker}>{kicker}</AppText>
          <AppText style={styles.heroTitle}>{idea.title}</AppText>
          <AppText style={styles.heroKicker}>Added by {idea.created_by_username}</AppText>

          <View style={styles.heartRow}>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ selected: idea.hearted_by_me }}
              style={styles.heartPill}
              onPress={() => toggleHeart.mutate(idea.id)}
            >
              <Heart
                size={16}
                color={colors.onImage}
                fill={idea.hearted_by_me ? colors.onImage : 'transparent'}
              />
              <AppText style={styles.heartPillText}>
                {idea.hearted_by_me ? 'Hearted' : 'Heart it'}
              </AppText>
            </Pressable>
            <IdeaFaces people={idea.hearted_by} size={26} />
          </View>
        </View>

        <View style={styles.body}>
          <View style={styles.bigButtons}>
            <Pressable
              accessibilityRole="button"
              style={[styles.bigButton, idea.scheduled_date && styles.bigButtonPrimary]}
              onPress={() => setSheet('schedule')}
            >
              <CalendarPlus
                size={18}
                color={idea.scheduled_date ? colors.textInverse : colors.text}
              />
              <AppText
                style={[styles.bigButtonText, idea.scheduled_date && styles.bigButtonTextDark]}
                numberOfLines={1}
              >
                {scheduledLabel ?? 'Schedule it'}
              </AppText>
            </Pressable>

            <Pressable
              accessibilityRole="button"
              accessibilityState={{ checked: done }}
              style={[styles.bigButton, done && styles.bigButtonDone]}
              onPress={checkOff}
            >
              <Check size={18} strokeWidth={2.4} color={done ? colors.textInverse : colors.text} />
              <AppText style={[styles.bigButtonText, done && styles.bigButtonTextDark]}>
                {done ? (isHike ? 'Hiked' : 'Done') : isHike ? 'We hiked it' : 'Mark done'}
              </AppText>
            </Pressable>
          </View>

          {done && (
            <Pressable accessibilityRole="button" style={ideaStyles.linkButton} onPress={() => makeMemory()}>
              <AppText style={ideaStyles.linkButtonText}>Turn it into a memory</AppText>
            </Pressable>
          )}

          {!done && (
            <Pressable accessibilityRole="button" style={ideaStyles.linkButton} onPress={saveForLater}>
              <AppText style={ideaStyles.linkButtonText}>Save to {SOMEDAY_NAME} for next time</AppText>
            </Pressable>
          )}

          {(point || idea.address || website || idea.phone || idea.link) && (
            <View style={styles.card}>
              <AppText style={styles.cardLabel}>Place</AppText>
              {!!idea.address && <AppText style={styles.cardText}>{idea.address}</AppText>}
              {idea.any_location && (
                <AppText style={styles.cardMuted}>
                  Any location: during the trip, Near you now shows the closest one.
                </AppText>
              )}

              {point && (
                <View style={styles.miniMap}>
                  <MapView
                    style={{ flex: 1 }}
                    initialRegion={{ ...point, latitudeDelta: 0.01, longitudeDelta: 0.01 }}
                    scrollEnabled={false}
                    zoomEnabled={false}
                    userInterfaceStyle="dark"
                  >
                    <Marker coordinate={point} />
                  </MapView>
                </View>
              )}

              <View style={styles.actions}>
                {(point || idea.address) && (
                  <Pressable
                    accessibilityRole="button"
                    style={styles.action}
                    onPress={() =>
                      point ? openDirections(point, idea.title) : openAddress(idea.address)
                    }
                  >
                    <Navigation size={18} color={colors.primary} />
                    <AppText style={styles.actionText}>Directions</AppText>
                  </Pressable>
                )}
                {!!website && (
                  <Pressable
                    accessibilityRole="button"
                    style={styles.action}
                    onPress={() => Linking.openURL(website)}
                  >
                    <Globe size={18} color={colors.primary} />
                    <AppText style={styles.actionText}>Website</AppText>
                  </Pressable>
                )}
                {!!idea.phone && (
                  <Pressable
                    accessibilityRole="button"
                    style={styles.action}
                    onPress={() => Linking.openURL(`tel:${idea.phone.replace(/[^\d+]/g, '')}`)}
                  >
                    <Phone size={18} color={colors.primary} />
                    <AppText style={styles.actionText}>Call</AppText>
                  </Pressable>
                )}
                {!!idea.link && (
                  <Pressable
                    accessibilityRole="button"
                    style={styles.action}
                    onPress={() => Linking.openURL(idea.link)}
                  >
                    <Link2 size={18} color={colors.primary} />
                    <AppText style={styles.actionText}>
                      {/alltrails\.com/i.test(idea.link) ? 'AllTrails' : isHike ? 'Trail' : 'Link'}
                    </AppText>
                  </Pressable>
                )}
              </View>
            </View>
          )}

          {(isHike || idea.note || idea.price_level || idea.needs_booking || idea.open_late) && (
            <View style={styles.card}>
              <AppText style={styles.cardLabel}>{isHike ? 'Trail' : 'Notes'}</AppText>
              {!!idea.note && <AppText style={styles.cardText}>{idea.note}</AppText>}
              <IdeaTags idea={{ ...idea, any_location: false }} />
            </View>
          )}

          <View style={styles.card}>
            <AppText style={styles.cardLabel}>
              Comments{comments.length ? ` (${comments.length})` : ''}
            </AppText>
            {comments.map((comment) => (
              <Pressable
                key={comment.id}
                style={styles.comment}
                onLongPress={() =>
                  comment.is_mine &&
                  Alert.alert('Delete comment?', undefined, [
                    { text: 'Cancel', style: 'cancel' },
                    {
                      text: 'Delete',
                      style: 'destructive',
                      onPress: () => deleteComment.mutate(comment.id),
                    },
                  ])
                }
              >
                <View
                  style={[ideaStyles.face, { width: 28, height: 28, borderRadius: 14, backgroundColor: personColor(comment.user) }]}
                >
                  <AppText style={ideaStyles.faceText}>
                    {comment.username.slice(0, 1).toUpperCase()}
                  </AppText>
                </View>
                <View style={{ flex: 1 }}>
                  <AppText style={styles.commentName}>{comment.username}</AppText>
                  <AppText style={styles.commentText}>{comment.text}</AppText>
                </View>
              </Pressable>
            ))}
            <View style={styles.commentInputRow}>
              <TextInput
                style={styles.commentInput}
                placeholder="Say something about it"
                placeholderTextColor={colors.textSubtle}
                value={draft}
                onChangeText={setDraft}
                onSubmitEditing={sendComment}
                returnKeyType="send"
              />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Post comment"
                style={styles.sendButton}
                onPress={sendComment}
              >
                <SendHorizontal size={18} color={colors.textInverse} />
              </Pressable>
            </View>
          </View>

          {idea.can_edit && (
            <View style={styles.ownerRow}>
              <Pressable accessibilityRole="button" onPress={() => setSheet('edit')}>
                <AppText style={styles.ownerText}>Edit</AppText>
              </Pressable>
              <Pressable accessibilityRole="button" onPress={confirmRemove}>
                <AppText style={[styles.ownerText, styles.removeText]}>Remove</AppText>
              </Pressable>
            </View>
          )}
        </View>
      </ScrollView>

      {isHike && (
        <HikedSheet
          visible={sheet === 'hiked'}
          pets={trip.pets ?? []}
          saving={markHiked.isPending}
          onClose={() => setSheet(null)}
          onSave={saveHike}
        />
      )}

      <ScheduleSheet
        visible={sheet === 'schedule'}
        trip={trip}
        date={idea.scheduled_date}
        time={idea.scheduled_time?.slice(0, 5) ?? null}
        saving={schedule.isPending}
        onClose={() => setSheet(null)}
        onSave={(date, time) =>
          schedule.mutate(
            { id: idea.id, date, time },
            {
              onSuccess: () => setSheet(null),
              onError: () => Alert.alert('Error', 'Could not schedule it.'),
            }
          )
        }
      />

      <IdeaFormSheet
        visible={sheet === 'edit'}
        idea={idea}
        near={point}
        placeLabel={trip.destination_name || trip.title}
        saving={update.isPending}
        onClose={() => setSheet(null)}
        onSave={(fields) =>
          update.mutate(
            { id: idea.id, ...fields },
            {
              onSuccess: () => setSheet(null),
              onError: () => Alert.alert('Error', 'Could not save the changes.'),
            }
          )
        }
      />
    </View>
  );
}
