// Circles: the people you share memories and plans with. Photo cards (cover
// = latest memory), your solo stuff in a slim "Just me" card on top, archived
// circles behind one link. New people get quick-start tiles.

import { useState } from 'react';
import { ActivityIndicator, Alert, Image, Pressable, RefreshControl, ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ChevronRight } from 'lucide-react-native';

import { AppText } from '@/components/ui/AppText';
import { CirclePhotoCard } from '@/components/circles/CirclePhotoCard';
import { PendingInvites } from '@/components/circles/PendingInvites';
import { useMe } from '@/hooks/me/useMe';
import { getAllCircles, getJustMeCircle } from '@/services/circles';
import { circlesTabStyles as s } from '@/styles/circles/circlesTabStyles';
import { colors } from '@/theme/colors';

import type { Circle } from '@/types/circle';

const QUICK = [
  { kind: 'couple', emoji: '💞', title: 'My partner', meta: 'Just the two of you' },
  { kind: 'family', emoji: '🏡', title: 'Family', meta: 'Parents, kids, siblings' },
  { kind: 'friends', emoji: '🎉', title: 'Friends', meta: 'Your crew or a trip group' },
  { kind: 'solo', emoji: '🧭', title: 'Just me', meta: 'Plan and remember solo' },
];

const open = (id: number) => router.push({ pathname: '/circles/[id]', params: { id: String(id) } });

export default function CirclesScreen() {
  const qc = useQueryClient();
  const { data, isLoading, isError, refetch, isRefetching } = useQuery({ queryKey: ['circles', 'all'], queryFn: getAllCircles });
  const circles = data ?? [];
  const { data: me } = useMe();
  const [showArchived, setShowArchived] = useState(false);

  const solo = circles.find((c) => c.circle_type === 'solo' && !c.is_archived);
  const groups = circles.filter((c) => c.circle_type !== 'solo' && !c.is_archived);
  const archived = circles.filter((c) => c.is_archived);
  // Only decide "new here" once the list has really loaded; while loading or
  // after an error, say so instead of showing just the Just me card.
  const loaded = data !== undefined;
  const empty = loaded && !solo && !groups.length;

  async function openJustMe() {
    try {
      const c = await getJustMeCircle();
      qc.invalidateQueries({ queryKey: ['circles'] });
      open(c.id);
    } catch {
      Alert.alert('Could not open Just me', 'Check your connection and try again.');
    }
  }

  function quickStart(kind: string) {
    if (kind === 'solo') void openJustMe();
    else router.push({ pathname: '/create-circle', params: { kind } });
  }

  const soloCard = (c?: Circle) => (
    <Pressable accessibilityRole="button" style={s.solo} onPress={() => (c ? open(c.id) : openJustMe())}>
      <View style={{ width: 46, height: 46, borderRadius: 23, overflow: 'hidden', backgroundColor: colors.surfaceMuted, alignItems: 'center', justifyContent: 'center' }}>
        {me?.photo_url ? (
          <Image source={{ uri: me.photo_url }} style={{ width: 46, height: 46 }} />
        ) : (
          <AppText style={{ fontSize: 22 }}>🧭</AppText>
        )}
      </View>
      <View style={{ flex: 1 }}>
        <AppText style={s.soloTitle}>Just me</AppText>
        <AppText style={s.soloMeta}>
          {c && (c.memory_count || c.trip_count)
            ? [c.trip_count ? `${c.trip_count} ${c.trip_count === 1 ? 'trip' : 'trips'}` : '', c.memory_count ? `${c.memory_count} ${c.memory_count === 1 ? 'memory' : 'memories'}` : ''].filter(Boolean).join(' · ')
            : 'Your solo trips and memories'}
        </AppText>
      </View>
      <ChevronRight size={20} color={colors.textSubtle} />
    </Pressable>
  );

  return (
    <ScrollView
      style={s.screen}
      contentContainerStyle={s.content}
      showsVerticalScrollIndicator={false}
      refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={() => void refetch()} tintColor={colors.textMuted} />}
    >
      <View style={s.header}>
        <AppText style={s.title}>Circles</AppText>
      </View>

      <PendingInvites />

      {!loaded ? (
        isError && !isLoading ? (
          <View style={{ alignItems: 'center', paddingVertical: 48, gap: 12 }}>
            <AppText style={s.soloTitle}>Couldn’t load your circles</AppText>
            <AppText style={s.soloMeta}>Check your connection and try again.</AppText>
            <AppText accessibilityRole="button" style={s.codeLink} onPress={() => void refetch()}>
              Try again
            </AppText>
          </View>
        ) : (
          <View style={{ alignItems: 'center', paddingVertical: 48 }}>
            <ActivityIndicator color={colors.textMuted} />
          </View>
        )
      ) : empty ? (
        <>
          <AppText style={s.intro}>Who do you want to remember things with?</AppText>
          <View style={s.tiles}>
            {QUICK.map((q) => (
              <Pressable key={q.kind} accessibilityRole="button" style={s.tile} onPress={() => quickStart(q.kind)}>
                <AppText style={s.tileEmoji}>{q.emoji}</AppText>
                <AppText style={s.tileTitle}>{q.title}</AppText>
                <AppText style={s.tileMeta}>{q.meta}</AppText>
              </Pressable>
            ))}
          </View>
          <AppText style={s.foot}>You can invite people any time, or never.</AppText>
          <AppText accessibilityRole="button" style={s.codeLink} onPress={() => router.push('/join')}>
            Have an invite code?
          </AppText>
        </>
      ) : (
        <>
          {soloCard(solo)}
          {groups.map((c) => (
            <CirclePhotoCard key={c.id} circle={c} onPress={() => open(c.id)} />
          ))}
          {archived.length > 0 && (
            <AppText accessibilityRole="button" style={s.archivedLink} onPress={() => setShowArchived((v) => !v)}>
              {showArchived ? 'Hide archived' : `${archived.length} archived ${archived.length === 1 ? 'circle' : 'circles'} ›`}
            </AppText>
          )}
          {showArchived && archived.map((c) => <CirclePhotoCard key={c.id} circle={c} onPress={() => open(c.id)} />)}
          {!showArchived && (
            <AppText accessibilityRole="button" style={[s.codeLink, { fontSize: 13 }]} onPress={() => router.push('/join')}>
              Have an invite code?
            </AppText>
          )}
        </>
      )}
    </ScrollView>
  );
}
