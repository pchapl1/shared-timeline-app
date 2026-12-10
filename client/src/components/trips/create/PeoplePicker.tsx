// "Who's going?" by face: everyone you share a circle with. Circle chips
// below select a whole circle at once (Phillip, Dec 8: "can you truly only
// select from a list?").

import { Pressable, ScrollView, View } from 'react-native';
import { Photo as Image } from '@/components/ui/Photo';
import { Check } from 'lucide-react-native';

import { AppText } from '@/components/ui/AppText';
import { brand, colors, personTints } from '@/theme/colors';
import { fonts } from '@/theme/typography';

import type { Circle } from '@/types/circle';

export type Person = { id: number; name: string; photo_url: string | null };

export function peopleFrom(circles: Circle[], meId?: number) {
  const seen = new Map<number, Person>();
  for (const c of circles) {
    if (c.is_archived) continue;
    for (const p of c.people ?? []) {
      if (p.id !== meId && !seen.has(p.id)) seen.set(p.id, p);
    }
  }
  return [...seen.values()];
}

function Face({ person, index, on, onPress }: { person: Person; index: number; on: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: on }}
      accessibilityLabel={person.name}
      onPress={onPress}
      style={{ alignItems: 'center', width: 64 }}
    >
      <View
        style={{
          width: 54, height: 54, borderRadius: 27, overflow: 'hidden', alignItems: 'center', justifyContent: 'center',
          backgroundColor: personTints[index % personTints.length],
          borderWidth: 3, borderColor: on ? colors.primary : 'transparent',
          opacity: on ? 1 : 0.55,
        }}
      >
        {person.photo_url ? (
          <Image source={{ uri: person.photo_url }} style={{ width: 54, height: 54 }} />
        ) : (
          <AppText style={{ fontSize: 20, fontFamily: fonts.bold, color: brand.white }}>
            {person.name.charAt(0).toUpperCase()}
          </AppText>
        )}
      </View>
      {on ? (
        <View style={{ position: 'absolute', right: 4, top: 36, width: 20, height: 20, borderRadius: 10, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: colors.background }}>
          <Check size={11} strokeWidth={3} color={colors.textInverse} />
        </View>
      ) : null}
      <AppText numberOfLines={1} style={{ marginTop: 4, fontSize: 12, color: on ? colors.text : colors.textSubtle }}>
        {person.name}
      </AppText>
    </Pressable>
  );
}

export function PeoplePicker({
  circles, meId, selected, onChange,
}: {
  circles: Circle[];
  meId?: number;
  selected: number[];
  onChange: (ids: number[]) => void;
}) {
  const people = peopleFrom(circles, meId);
  const groups = circles.filter((c) => c.circle_type !== 'solo' && !c.is_archived && (c.people?.length ?? 0) > 1);
  const toggle = (id: number) =>
    onChange(selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id]);

  return (
    <View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6, paddingVertical: 4 }}>
        <View style={{ alignItems: 'center', width: 64 }}>
          <View style={{ width: 54, height: 54, borderRadius: 27, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primary, borderWidth: 3, borderColor: colors.primary }}>
            <AppText style={{ fontSize: 15, fontFamily: fonts.bold, color: colors.textInverse }}>You</AppText>
          </View>
          <AppText style={{ marginTop: 4, fontSize: 12, color: colors.text }}>You</AppText>
        </View>
        {people.map((p, i) => (
          <Face key={p.id} person={p} index={i} on={selected.includes(p.id)} onPress={() => toggle(p.id)} />
        ))}
      </ScrollView>

      {groups.length > 0 && (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
          {groups.map((c) => {
            const ids = (c.people ?? []).map((p) => p.id).filter((id) => id !== meId);
            const all = ids.length > 0 && ids.every((id) => selected.includes(id));
            return (
              <Pressable
                key={c.id}
                accessibilityRole="button"
                accessibilityState={{ selected: all }}
                onPress={() => onChange(all ? selected.filter((id) => !ids.includes(id)) : [...new Set([...selected, ...ids])])}
                style={{
                  paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999, borderWidth: 1,
                  borderColor: all ? colors.text : colors.border,
                  backgroundColor: all ? colors.text : colors.surface,
                }}
              >
                <AppText style={{ fontSize: 13, fontFamily: all ? fonts.semibold : fonts.regular, color: all ? colors.background : colors.textMuted }}>
                  {all ? '✓ ' : '+ '}{c.name}
                </AppText>
              </Pressable>
            );
          })}
        </View>
      )}

      <AppText style={{ marginTop: 10, fontSize: 13, color: colors.textSubtle }}>
        Someone new? You’ll get an invite link to share once the trip is made.
      </AppText>
    </View>
  );
}

// Which circle the trip lives in: the smallest circle that holds everyone
// picked (they already share it), otherwise your Just me circle with the
// others invited as guests who see only this trip.
export function circleForPeople(circles: Circle[], selected: number[], meId?: number): number | null {
  if (!selected.length) return null;
  const fits = circles
    .filter((c) => c.circle_type !== 'solo' && !c.is_archived)
    .filter((c) => {
      const ids = new Set((c.people ?? []).map((p) => p.id));
      return selected.every((id) => ids.has(id)) && (meId === undefined || ids.has(meId));
    })
    .sort((a, b) => a.member_count - b.member_count);
  return fits[0]?.id ?? null;
}
