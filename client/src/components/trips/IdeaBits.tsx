// Small pieces shared by the ideas list and the idea page.

import { View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { priceLabels } from '@/components/trips/tripPlanningMeta';
import { colors } from '@/theme/colors';
import { ideaStyles as styles } from '@/styles/trips/ideaStyles';

import type { IdeaPerson, TripIdea } from '@/types/trip';

// Each person keeps the same colour everywhere.
export function personColor(id: number) {
  return colors.sunset[id % colors.sunset.length];
}

export function IdeaFaces({ people, size = 22 }: { people: IdeaPerson[]; size?: number }) {
  if (!people.length) return null;

  const shown = people.slice(0, 4);
  const extra = people.length - shown.length;

  return (
    <View style={styles.faces} accessibilityLabel={`Hearted by ${people.map((p) => p.username).join(', ')}`}>
      {shown.map((person, index) => (
        <View
          key={person.id}
          style={[
            styles.face,
            {
              width: size,
              height: size,
              borderRadius: size / 2,
              marginLeft: index === 0 ? 0 : -size / 3,
              backgroundColor: personColor(person.id),
            },
          ]}
        >
          <AppText style={[styles.faceText, { fontSize: size * 0.45 }]}>
            {person.username.slice(0, 1).toUpperCase()}
          </AppText>
        </View>
      ))}
      {extra > 0 && (
        <AppText style={[styles.faceText, { color: colors.textSubtle, marginLeft: 4 }]}>
          +{extra}
        </AppText>
      )}
    </View>
  );
}

export function ideaTagLabels(idea: Pick<TripIdea, 'price_level' | 'needs_booking' | 'open_late' | 'any_location'>) {
  return [
    idea.price_level ? { label: priceLabels[idea.price_level - 1], strong: false } : null,
    idea.needs_booking ? { label: 'Needs booking', strong: true } : null,
    idea.open_late ? { label: 'Open late', strong: false } : null,
    idea.any_location ? { label: 'Any location', strong: false } : null,
  ].filter(Boolean) as { label: string; strong: boolean }[];
}

export function IdeaTags({ idea }: { idea: TripIdea }) {
  const tags = ideaTagLabels(idea);
  if (!tags.length) return null;

  return (
    <View style={styles.tags}>
      {tags.map((tag) => (
        <View key={tag.label} style={[styles.tag, tag.strong && styles.tagStrong]}>
          <AppText style={[styles.tagText, tag.strong && styles.tagStrongText]}>
            {tag.label}
          </AppText>
        </View>
      ))}
    </View>
  );
}
