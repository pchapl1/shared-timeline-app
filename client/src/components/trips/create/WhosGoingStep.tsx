// "Who's going?" for a new trip: Just me (picked by default) or a circle.

import { Pressable, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { CircleAvatar } from '@/components/circles/CircleAvatar';
import { colors } from '@/theme/colors';
import { fonts } from '@/theme/typography';

import type { Circle } from '@/types/circle';

export const JUST_ME = 0;

function Row({ selected, onPress, avatar, title, meta }: {
  selected: boolean; onPress: () => void; avatar: React.ReactNode; title: string; meta: string;
}) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={{
        flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 16, marginBottom: 8,
        borderWidth: 1, borderColor: selected ? colors.primary : colors.border,
        backgroundColor: selected ? 'rgba(255,138,61,0.12)' : colors.surface,
      }}
    >
      {avatar}
      <View style={{ flex: 1 }}>
        <AppText style={{ fontSize: 16, fontFamily: fonts.bold, color: colors.text }}>{title}</AppText>
        <AppText style={{ fontSize: 13, color: colors.textSubtle }}>{meta}</AppText>
      </View>
    </Pressable>
  );
}

export function WhosGoingStep({ circles, value, onChange }: {
  circles: Circle[]; value: number; onChange: (id: number) => void;
}) {
  const groups = circles.filter((c) => c.circle_type !== 'solo' && !c.is_archived);
  return (
    <View>
      <Row
        selected={value === JUST_ME}
        onPress={() => onChange(JUST_ME)}
        avatar={<CircleAvatar circle={{ avatar: null, circle_type: 'solo', name: 'Just me' }} />}
        title="Just me"
        meta="Plan on your own. Invite people any time."
      />
      {groups.map((c) => (
        <Row
          key={c.id}
          selected={value === c.id}
          onPress={() => onChange(c.id)}
          avatar={<CircleAvatar circle={c} />}
          title={c.name}
          meta={(c.people ?? []).map((p) => p.name).join(', ') || `${c.member_count} people`}
        />
      ))}
    </View>
  );
}
