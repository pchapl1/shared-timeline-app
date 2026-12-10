// A circle on the Circles tab: its latest photo as the cover, the faces in
// it, and what happened last.

import { Pressable, View } from 'react-native';
import { Photo as Image } from '@/components/ui/Photo';
import { format, formatDistanceToNowStrict, parseISO } from 'date-fns';

import { AppText } from '@/components/ui/AppText';
import { personTints } from '@/theme/colors';
import { circleGradient } from '@/utils/circles/circleLook';
import { circlesTabStyles as s } from '@/styles/circles/circlesTabStyles';

import type { Circle } from '@/types/circle';

const FACE_COLORS = personTints;

export function Faces({ people }: { people: NonNullable<Circle['people']> }) {
  return (
    <View style={s.faces}>
      {people.slice(0, 5).map((p, i) => (
        <View key={p.id} style={[s.face, { marginLeft: i ? -8 : 0, backgroundColor: FACE_COLORS[i % FACE_COLORS.length] }]}>
          {p.photo_url ? (
            <Image source={{ uri: p.photo_url }} style={{ width: 28, height: 28 }} />
          ) : (
            <AppText style={s.faceText}>{p.name.charAt(0).toUpperCase()}</AppText>
          )}
        </View>
      ))}
    </View>
  );
}

function when(iso: string) {
  const d = parseISO(iso);
  const days = (Date.now() - d.getTime()) / 86400000;
  if (days < 0) return format(d, 'MMM d');
  if (days < 1) return 'today';
  if (days < 14) return `${formatDistanceToNowStrict(d)} ago`;
  return format(d, days > 300 ? 'MMM yyyy' : 'MMM d');
}

function metaLine(c: Circle) {
  const bits = [`${c.memory_count} ${c.memory_count === 1 ? 'memory' : 'memories'}`];
  if (c.trip_count) bits.push(`${c.trip_count} ${c.trip_count === 1 ? 'trip' : 'trips'}`);
  if (c.member_count > 1) bits.push(`${c.member_count} people`);
  return bits.join(' · ');
}

export function CirclePhotoCard({ circle, onPress }: { circle: Circle; onPress: () => void }) {
  const latest = circle.latest_memory;
  const photo = latest?.photo_url || circle.cover_photo;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={circle.name} onPress={onPress} style={s.card}>
      <View style={[s.cover, { backgroundColor: circleGradient(circle.id) }]}>
        {photo ? <Image source={{ uri: photo }} style={s.coverImage} resizeMode="cover" /> : null}
        <View style={s.coverFade} />
        <View style={s.coverBottom}>
          <View style={{ flex: 1 }}>
            <AppText style={s.name}>{circle.name}</AppText>
            <AppText style={s.latest}>
              {latest ? `${latest.title} · ${when(latest.date)}` : 'No memories yet'}
            </AppText>
          </View>
          <Faces people={circle.people ?? []} />
        </View>
      </View>
      <AppText style={s.meta}>{metaLine(circle)}</AppText>
    </Pressable>
  );
}
