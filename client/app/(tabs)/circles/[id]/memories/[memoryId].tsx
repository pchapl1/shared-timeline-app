import { useState } from 'react';
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  TextInput,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';

import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { format, formatDistanceToNow } from 'date-fns';
import { useQueryClient } from '@tanstack/react-query';

import { AppScreen } from '@/components/ui/layout/AppScreen';
import { AppText } from '@/components/ui/AppText';
import { Avatar } from '@/components/ui/Avatar';
import { ChevronLeft, Ellipsis, Heart, MessageCircle, Send } from 'lucide-react-native';

import { useAuth } from '@/context/AuthContext';
import { useMemory } from '@/hooks/useMemory';
import { useMemoryCommentsSocket } from '@/hooks/useMemoryCommentsSocket';
import { useDeleteMemory } from '@/hooks/memories/useDeleteMemory';

import {
  createMemoryComment,
  deleteMemoryComment,
  toggleMemoryReaction,
} from '@/services/memories';
import { useMe } from '@/hooks/me/useMe';
import { MemoryWeatherChip } from '@/components/weather/MemoryWeatherChip';
import { localDay } from '@/utils/dates';

import { brand, colors } from '@/theme/colors';
import { memoryDetailStyles as styles } from '@/styles/memoryDetailStyles';
import { photoModalStyles } from '@/styles/photoModalStyles';

export default function MemoryDetailScreen() {
  const { memoryId, id } = useLocalSearchParams<{
    memoryId: string;
    id: string;
  }>();

  const { isLoading } = useAuth();
  const queryClient = useQueryClient();

  const { data: memory, isLoading: memoryLoading } =
    useMemory(memoryId);

  const deleteMemoryMutation = useDeleteMemory(Number(id));

  useMemoryCommentsSocket(memoryId);

  const [selectedPhoto, setSelectedPhoto] = useState<string | null>(
    null
  );
  const [commentText, setCommentText] = useState('');
  const [page, setPage] = useState(0);
  const { width } = useWindowDimensions();
  const { data: me } = useMe();
  const [isSubmittingComment, setIsSubmittingComment] =
    useState(false);

  function handleDeleteMemory() {
    if (!memory) {
      return;
    }

    Alert.alert(
      'Delete Memory',
      `Are you sure you want to delete "${memory.title}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteMemoryMutation.mutateAsync(memory.id);
              router.replace(`/circles/${id}`);
            } catch (error) {
              console.error(error);
              Alert.alert('Error', 'Could not delete memory.');
            }
          },
        },
      ]
    );
  }

  async function handleCreateComment() {
    const trimmedComment = commentText.trim();

    if (!trimmedComment || !memoryId || !memory) {
      return;
    }

    try {
      setIsSubmittingComment(true);

      const response = await createMemoryComment(
        memory.id,
        trimmedComment
      );

      queryClient.setQueryData(['memory', memoryId], {
        ...memory,
        comments: [...(memory.comments ?? []), response.data],
        comment_count: (memory.comment_count ?? 0) + 1,
      });

      queryClient.invalidateQueries({
        queryKey: ['memories', Number(id)],
      });

      setCommentText('');
    } catch (error) {
      console.error(error);
      Alert.alert('Error', 'Could not add comment.');
    } finally {
      setIsSubmittingComment(false);
    }
  }

  async function handleDeleteComment(commentId: number) {
    if (!memoryId || !memory) {
      return;
    }

    try {
      await deleteMemoryComment(memory.id, commentId);

      queryClient.setQueryData(['memory', memoryId], {
        ...memory,
        comments: memory.comments?.filter(
          (comment) => comment.id !== commentId
        ),
        comment_count: Math.max(
          (memory.comment_count ?? 1) - 1,
          0
        ),
      });

      queryClient.invalidateQueries({
        queryKey: ['memories', Number(id)],
      });
    } catch (error) {
      console.error(error);
      Alert.alert('Error', 'Could not delete comment.');
    }
  }

  if (isLoading || memoryLoading || !memory) {
    return (
      <AppScreen>
        <View style={styles.loadingContainer}>
          <AppText variant="bodyStrong" color={colors.textMuted}>
            Loading memory...
          </AppText>
        </View>
      </AppScreen>
    );
  }

  const photos = (memory.photos?.length ? memory.photos.map((p) => p.image) : memory.photo ? [memory.photo] : []) as string[];
  const commentCount = memory.comment_count ?? memory.comments?.length ?? 0;
  const mine = !!me?.id && memory.created_by?.id === me.id;
  const poster = memory.created_by?.username ?? 'Someone';
  const where = [memory.circle_name, memory.trip_title].filter(Boolean).join(' · ');
  const when = format(localDay(memory.memory_date), 'MMM d, yyyy');

  function openMenu() {
    if (!mine) return;
    Alert.alert(memory!.title, undefined, [
      {
        text: 'Edit',
        onPress: () =>
          router.push({
            pathname: '/circles/[id]/memories/edit/[memoryId]',
            params: { id: String(id), memoryId: String(memory!.id) },
          }),
      },
      { text: 'Delete', style: 'destructive', onPress: handleDeleteMemory },
      { text: 'Cancel', style: 'cancel' },
    ]);
  }

  async function toggleHeart() {
    const had = !!memory!.has_reacted;
    queryClient.setQueryData(['memory', memoryId], {
      ...memory,
      has_reacted: !had,
      reaction_count: Math.max((memory!.reaction_count ?? 0) + (had ? -1 : 1), 0),
    });
    try {
      await toggleMemoryReaction(memory!.id);
    } catch {
      queryClient.invalidateQueries({ queryKey: ['memory', memoryId] });
    }
  }

  // Photo first (Phillip's pick, Dec 8): the photos fill the top, the story
  // sits right under them, and edit/delete live in the ••• menu.
  return (
    <AppScreen padded={false}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 200 }} keyboardShouldPersistTaps="handled">
        <View style={{ height: 420, backgroundColor: colors.surfaceMuted }}>
          {photos.length ? (
            <ScrollView
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              onMomentumScrollEnd={(e) => setPage(Math.round(e.nativeEvent.contentOffset.x / width))}
            >
              {photos.map((uri) => (
                <Pressable key={uri} accessibilityRole="imagebutton" accessibilityLabel="Open photo" onPress={() => setSelectedPhoto(uri)}>
                  <Image source={{ uri }} style={{ width, height: 420 }} contentFit="cover" />
                </Pressable>
              ))}
            </ScrollView>
          ) : null}

          <View style={styles.topBar}>
            <Pressable accessibilityRole="button" accessibilityLabel="Back" style={styles.roundButton} onPress={() => (router.canGoBack() ? router.back() : router.replace(`/circles/${id}`))}>
              <ChevronLeft size={22} strokeWidth={2} color={brand.white} />
            </Pressable>
            {mine ? (
              <Pressable accessibilityRole="button" accessibilityLabel="Memory options" style={styles.roundButton} onPress={openMenu}>
                <Ellipsis size={22} strokeWidth={2} color={brand.white} />
              </Pressable>
            ) : null}
          </View>

          {photos.length > 1 ? (
            <View style={styles.dots}>
              {photos.map((uri, i) => (
                <View key={uri} style={[styles.dot, i === page && styles.dotOn]} />
              ))}
            </View>
          ) : null}
        </View>

        <View style={styles.body}>
          <AppText style={styles.kicker}>
            {when}{memory.location_name ? ` · ${memory.location_name}` : ''}
          </AppText>
          <MemoryWeatherChip memoryId={memory.id} style={{ marginTop: 6 }} />
          <AppText style={styles.title}>{memory.title}</AppText>

          <View style={styles.byRow}>
            <Avatar label={poster} size={26} />
            <AppText style={styles.byText} numberOfLines={1}>
              {poster}{where ? ` · ${where}` : ''}
            </AppText>
          </View>

          {memory.description ? <AppText style={styles.story}>{memory.description}</AppText> : null}

          <View style={styles.actions}>
            <Pressable accessibilityRole="button" accessibilityState={{ selected: !!memory.has_reacted }} hitSlop={8} onPress={toggleHeart} style={styles.action}>
              <Heart size={21} color={colors.accent} fill={memory.has_reacted ? colors.accent : 'transparent'} />
              <AppText style={[styles.actionText, { color: colors.accent }]}>{memory.reaction_count ?? 0}</AppText>
            </Pressable>
            <View style={styles.action}>
              <MessageCircle size={21} color={colors.textMuted} />
              <AppText style={styles.actionText}>
                {commentCount ? `${commentCount} ${commentCount === 1 ? 'comment' : 'comments'}` : 'Comment'}
              </AppText>
            </View>
          </View>

          {(memory.comments ?? []).map((comment) => (
            <View key={comment.id} style={styles.comment}>
              <Avatar label={comment.user.username} size={30} />
              <View style={{ flex: 1 }}>
                <AppText style={styles.commentWho}>
                  {comment.user.username}
                  <AppText style={styles.commentWhen}>{'  '}{formatDistanceToNow(new Date(comment.created_at), { addSuffix: true })}</AppText>
                </AppText>
                <AppText style={styles.commentText}>{comment.content}</AppText>
              </View>
              {me?.id === comment.user.id ? (
                <Pressable accessibilityRole="button" hitSlop={8} onPress={() => handleDeleteComment(comment.id)}>
                  <AppText style={styles.commentDelete}>Delete</AppText>
                </Pressable>
              ) : null}
            </View>
          ))}

          <View style={styles.composer}>
            <TextInput
              value={commentText}
              onChangeText={setCommentText}
              placeholder="Say something nice…"
              placeholderTextColor={colors.textSubtle}
              style={styles.composerInput}
              multiline
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Send comment"
              disabled={!commentText.trim() || isSubmittingComment}
              onPress={handleCreateComment}
              style={[styles.send, (!commentText.trim() || isSubmittingComment) && { opacity: 0.4 }]}
            >
              <Send size={17} color={colors.textInverse} />
            </Pressable>
          </View>
        </View>
      </ScrollView>

      <Modal
        visible={!!selectedPhoto}
        transparent
        animationType="fade"
        onRequestClose={() => setSelectedPhoto(null)}
      >
        <View style={photoModalStyles.photoModal}>
          <TouchableOpacity
            style={photoModalStyles.closeButton}
            onPress={() => setSelectedPhoto(null)}
          >
            <AppText color={colors.onImage}>✕</AppText>
          </TouchableOpacity>

          {selectedPhoto && (
            <Image
              source={{ uri: selectedPhoto }}
              style={photoModalStyles.fullscreenPhoto}
              contentFit="contain"
            />
          )}
        </View>
      </Modal>
    </AppScreen>
  );
}
