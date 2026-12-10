// One Someday item: who hearted it, your notes, comments, the place, and
// the two things you do with it: plan a trip, or tick it off (with a
// celebration and one tap to make it a memory).

import { useState } from 'react';
import { Alert, Linking, Pressable, ScrollView, TextInput, View } from 'react-native';

import { router, useLocalSearchParams } from 'expo-router';
import { format, parseISO } from 'date-fns';
import { Check, ChevronLeft, Heart, Link2, Navigation, Plane, SendHorizontal } from 'lucide-react-native';
import MapView, { Marker } from 'react-native-maps';

import { AppText } from '@/components/ui/AppText';
import { IdeaFaces, personColor } from '@/components/trips/IdeaBits';
import { SomedayAddSheet, SomedayDoneSheet } from '@/components/someday/SomedaySheets';
import {
  useAddSomedayComment,
  useDeleteSomeday,
  useDeleteSomedayComment,
  useSomeday,
  useSomedayComments,
  useSomedayDone,
  useToggleSomedayHeart,
  useUpdateSomeday,
} from '@/hooks/someday/useSomeday';
import { colors } from '@/theme/colors';
import { ideaPageStyles as styles, ideaStyles } from '@/styles/trips/ideaStyles';
import { openAddress, openDirections } from '@/utils/trips/openPlace';
import { SOMEDAY_NAME, somedayCategories, somedayPoint } from '@/utils/someday/somedayMeta';

import type { SomedayItem } from '@/types/someday';
import { LoadingScreen } from '@/components/ui/loading';

export default function SomedayItemScreen() {
  const { id, itemId } = useLocalSearchParams<{ id: string; itemId: string }>();
  const circleId = Number(id);
  const numericId = Number(itemId);

  const { data: items = [] } = useSomeday(circleId);
  const { data: comments = [] } = useSomedayComments(numericId);
  const item = items.find((entry) => entry.id === numericId);

  const toggleHeart = useToggleSomedayHeart(circleId);
  const setDone = useSomedayDone();
  const update = useUpdateSomeday();
  const remove = useDeleteSomeday();
  const addComment = useAddSomedayComment(numericId);
  const deleteComment = useDeleteSomedayComment(numericId);

  const [editing, setEditing] = useState(false);
  const [celebrating, setCelebrating] = useState<SomedayItem | null>(null);
  const [draft, setDraft] = useState('');

  function goBack() {
    if (router.canGoBack()) router.back();
    else router.replace({ pathname: '/circles/[id]', params: { id } });
  }

  if (!item) {
    return (
      <View style={styles.screen}>
        <LoadingScreen variant="page" style={{ paddingHorizontal: 20, paddingTop: 64 }} />
      </View>
    );
  }

  const meta = somedayCategories[item.category] ?? somedayCategories.other;
  const Icon = meta.icon;
  const point = somedayPoint(item);
  const done = !!item.done_at;
  const kicker = [meta.label, item.place_name].filter(Boolean).join(' · ');

  function makeMemory() {
    setCelebrating(null);
    router.push({
      pathname: '/circles/[id]/add-memory',
      params: {
        id,
        somedayId: String(item!.id),
        title: item!.title,
        date: format(new Date(), 'yyyy-MM-dd'),
        place: [item!.title, item!.place_name].filter(Boolean).join(', '),
        latitude: item!.latitude ?? '',
        longitude: item!.longitude ?? '',
      },
    });
  }

  function tickOff() {
    if (done) {
      Alert.alert('Not done after all?', 'It goes back on the list.', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Put it back', onPress: () => setDone.mutate({ id: item!.id, done: false }) },
      ]);
      return;
    }
    setDone.mutate(
      { id: item!.id, done: true },
      {
        onSuccess: (updated) => setCelebrating(updated),
        onError: () => Alert.alert('Error', 'Could not tick it off.'),
      }
    );
  }

  function planTrip() {
    router.push({
      pathname: '/circles/[id]/add-trip',
      params: {
        id,
        title: item!.place_name || item!.title,
        destination: [item!.place_name || item!.title, item!.address].filter(Boolean)[0] ?? '',
        latitude: item!.latitude ?? '',
        longitude: item!.longitude ?? '',
      },
    });
  }

  function confirmRemove() {
    Alert.alert('Remove it?', `Remove "${item!.title}" from ${SOMEDAY_NAME}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: () =>
          remove.mutate(item!.id, {
            onSuccess: goBack,
            onError: () => Alert.alert('Can’t remove this', 'Only the person who added it can remove it.'),
          }),
      },
    ]);
  }

  function sendComment() {
    const text = draft.trim();
    if (!text) return;
    addComment.mutate(text, {
      onSuccess: () => setDraft(''),
      onError: () => Alert.alert('Error', 'Could not post the comment.'),
    });
  }

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={[styles.hero, { backgroundColor: meta.tint }]}>
          <View style={styles.topRow}>
            <Pressable accessibilityRole="button" accessibilityLabel="Back" style={styles.roundButton} onPress={goBack}>
              <ChevronLeft size={22} color={colors.onImage} />
            </Pressable>
            <View style={styles.roundButton}>
              <Icon size={20} strokeWidth={1.8} color={colors.onImage} />
            </View>
          </View>

          <AppText style={styles.heroKicker}>{kicker}</AppText>
          <AppText style={styles.heroTitle}>{item.title}</AppText>
          <AppText style={styles.heroKicker}>
            Added by {item.created_by_username} · {format(parseISO(item.created_at), 'MMM yyyy')}
          </AppText>

          <View style={styles.heartRow}>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ selected: item.hearted_by_me }}
              style={styles.heartPill}
              onPress={() => toggleHeart.mutate(item.id)}
            >
              <Heart size={16} color={colors.onImage} fill={item.hearted_by_me ? colors.onImage : 'transparent'} />
              <AppText style={styles.heartPillText}>{item.hearted_by_me ? 'Hearted' : 'Heart it'}</AppText>
            </Pressable>
            <IdeaFaces people={item.hearted_by} size={26} />
          </View>
        </View>

        <View style={styles.body}>
          <View style={styles.bigButtons}>
            {!done && (
              <Pressable accessibilityRole="button" style={styles.bigButton} onPress={planTrip}>
                <Plane size={18} color={colors.text} />
                <AppText style={styles.bigButtonText}>Plan a trip</AppText>
              </Pressable>
            )}
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ checked: done }}
              style={[styles.bigButton, done && styles.bigButtonDone]}
              onPress={tickOff}
            >
              <Check size={18} strokeWidth={2.4} color={done ? colors.textInverse : colors.text} />
              <AppText style={[styles.bigButtonText, done && styles.bigButtonTextDark]}>
                {done ? `Done ${format(parseISO(item.done_at!), 'MMM d, yyyy')}` : 'Tick it off'}
              </AppText>
            </Pressable>
          </View>

          {done && !item.memory && (
            <Pressable accessibilityRole="button" style={ideaStyles.linkButton} onPress={makeMemory}>
              <AppText style={ideaStyles.linkButtonText}>Make it a memory</AppText>
            </Pressable>
          )}
          {!!item.memory && (
            <Pressable
              accessibilityRole="button"
              style={ideaStyles.linkButton}
              onPress={() =>
                router.push({
                  pathname: '/circles/[id]/memories/[memoryId]',
                  params: { id, memoryId: String(item.memory) },
                })
              }
            >
              <AppText style={ideaStyles.linkButtonText}>See the memory: {item.memory_title}</AppText>
            </Pressable>
          )}

          <Pressable
            accessibilityRole="button"
            style={styles.card}
            onPress={() => (item.can_edit ? setEditing(true) : undefined)}
          >
            <AppText style={styles.cardLabel}>Notes</AppText>
            {item.note ? (
              <AppText style={styles.cardText}>{item.note}</AppText>
            ) : (
              <AppText style={styles.cardMuted}>
                {item.can_edit ? 'Tap to add your thoughts or a question.' : 'No notes. Leave a comment below.'}
              </AppText>
            )}
          </Pressable>

          {(point || item.address || item.link) && (
            <View style={styles.card}>
              <AppText style={styles.cardLabel}>Place</AppText>
              {!!item.address && <AppText style={styles.cardText}>{item.address}</AppText>}
              {point && (
                <View style={styles.miniMap}>
                  <MapView
                    style={{ flex: 1 }}
                    initialRegion={{ ...point, latitudeDelta: 0.05, longitudeDelta: 0.05 }}
                    scrollEnabled={false}
                    zoomEnabled={false}
                    userInterfaceStyle="dark"
                  >
                    <Marker coordinate={point} />
                  </MapView>
                </View>
              )}
              <View style={styles.actions}>
                {(point || item.address) && (
                  <Pressable
                    accessibilityRole="button"
                    style={styles.action}
                    onPress={() => (point ? openDirections(point, item.title) : openAddress(item.address))}
                  >
                    <Navigation size={18} color={colors.primary} />
                    <AppText style={styles.actionText}>Directions</AppText>
                  </Pressable>
                )}
                {!!item.link && (
                  <Pressable accessibilityRole="button" style={styles.action} onPress={() => Linking.openURL(item.link)}>
                    <Link2 size={18} color={colors.primary} />
                    <AppText style={styles.actionText}>Link</AppText>
                  </Pressable>
                )}
              </View>
            </View>
          )}

          <View style={styles.card}>
            <AppText style={styles.cardLabel}>Comments{comments.length ? ` (${comments.length})` : ''}</AppText>
            {comments.map((comment) => (
              <Pressable
                key={comment.id}
                style={styles.comment}
                onLongPress={() =>
                  comment.is_mine &&
                  Alert.alert('Delete comment?', undefined, [
                    { text: 'Cancel', style: 'cancel' },
                    { text: 'Delete', style: 'destructive', onPress: () => deleteComment.mutate(comment.id) },
                  ])
                }
              >
                <View
                  style={[ideaStyles.face, { width: 28, height: 28, borderRadius: 14, backgroundColor: personColor(comment.user) }]}
                >
                  <AppText style={ideaStyles.faceText}>{comment.username.slice(0, 1).toUpperCase()}</AppText>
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
                placeholder="A thought or a question"
                placeholderTextColor={colors.textSubtle}
                value={draft}
                onChangeText={setDraft}
                onSubmitEditing={sendComment}
                returnKeyType="send"
              />
              <Pressable accessibilityRole="button" accessibilityLabel="Post comment" style={styles.sendButton} onPress={sendComment}>
                <SendHorizontal size={18} color={colors.textInverse} />
              </Pressable>
            </View>
          </View>

          {item.can_edit && (
            <View style={styles.ownerRow}>
              <Pressable accessibilityRole="button" onPress={() => setEditing(true)}>
                <AppText style={styles.ownerText}>Edit</AppText>
              </Pressable>
              <Pressable accessibilityRole="button" onPress={confirmRemove}>
                <AppText style={[styles.ownerText, styles.removeText]}>Remove</AppText>
              </Pressable>
            </View>
          )}
        </View>
      </ScrollView>

      <SomedayAddSheet
        visible={editing}
        item={item}
        saving={update.isPending}
        onClose={() => setEditing(false)}
        onSave={(fields) =>
          update.mutate(
            { id: item.id, ...fields },
            {
              onSuccess: () => setEditing(false),
              onError: () => Alert.alert('Error', 'Could not save the changes.'),
            }
          )
        }
      />

      <SomedayDoneSheet item={celebrating} onMakeMemory={makeMemory} onClose={() => setCelebrating(null)} />
    </View>
  );
}
