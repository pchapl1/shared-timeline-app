// Who's on a trip, with an Invite button (link or username). Guests joined
// through a trip link see only this trip, not the circle.

import { ActionSheetIOS, Alert, Platform, Pressable, Share, View } from 'react-native';
import { UserPlus } from 'lucide-react-native';

import { AppText } from '@/components/ui/AppText';
import { Faces } from '@/components/circles/CirclePhotoCard';
import { useCircle } from '@/hooks/circles/useCircle';
import { useInvite } from '@/hooks/trips/useGathering';
import { getTripJoinLink } from '@/services/trips';
import { colors } from '@/theme/colors';
import { fonts } from '@/theme/typography';

import type { Trip } from '@/types/trip';

export function TripPeople({ trip, style }: { trip: Trip; style?: object }) {
  const { data: circle } = useCircle(String(trip.circle));
  const invite = useInvite(trip.id);

  const circlePeople = circle?.people ?? (circle?.members ?? []).map((m) => ({ id: m.user, name: m.username, photo_url: null as string | null }));
  const guests = (trip.attendees ?? [])
    .filter((a) => !circlePeople.some((p) => p.id === a.user))
    .map((a) => ({ id: a.user, name: a.username, photo_url: null as string | null }));
  const people = [...circlePeople, ...guests];
  const solo = people.length <= 1;

  async function shareLink() {
    try {
      const link = await getTripJoinLink(trip.id);
      await Share.share({ message: `Join our ${trip.title} trip on Timelines: ${link.url}` });
    } catch {
      Alert.alert('Could not make a link', 'Check your connection and try again.');
    }
  }

  function byUsername() {
    Alert.prompt?.('Invite by username', 'Their exact Timelines username.', (name) => {
      if (!name?.trim()) return;
      invite.mutate(
        { tripId: trip.id, username: name.trim() },
        { onError: () => Alert.alert('No one has that username', 'Check the spelling, or send a link instead.') },
      );
    });
  }

  function openInvite() {
    if (Platform.OS !== 'ios') return void shareLink();
    ActionSheetIOS.showActionSheetWithOptions(
      { title: 'Invite to this trip', options: ['Share an invite link', 'Invite by username', 'Cancel'], cancelButtonIndex: 2 },
      (i) => { if (i === 0) void shareLink(); if (i === 1) byUsername(); },
    );
  }

  return (
    <View style={[{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.surface, borderRadius: 18, padding: 12 }, style]}>
      <Faces people={people} />
      <AppText style={{ flex: 1, fontSize: 13, color: colors.textMuted }} numberOfLines={1}>
        {solo ? 'Just you so far' : people.map((p) => p.name).join(', ')}
      </AppText>
      <Pressable
        accessibilityRole="button"
        onPress={openInvite}
        style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999, backgroundColor: colors.primary }}
      >
        <UserPlus size={15} color={colors.textInverse} />
        <AppText style={{ fontSize: 13, fontFamily: fonts.bold, color: colors.textInverse }}>Invite</AppText>
      </Pressable>
    </View>
  );
}
