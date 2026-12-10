// Small pieces shared by the ideas list and the idea page.

import { View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { priceLabels } from '@/components/trips/tripPlanningMeta';
import { climbLabel, difficultyLabels, distanceLabel, durationLabel } from '@/utils/trips/hikeUnits';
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

export function ideaTagLabels(
  idea: Pick<TripIdea, 'price_level' | 'needs_booking' | 'open_late' | 'any_location'> &
    Partial<Pick<TripIdea, 'category' | 'distance_km' | 'elevation_m' | 'duration_min' | 'difficulty' | 'dogs_ok'>>
) {
  if (idea.category === 'hike') {
    return [
      distanceLabel(idea.distance_km) ? { label: distanceLabel(idea.distance_km)!, strong: false } : null,
      climbLabel(idea.elevation_m) ? { label: climbLabel(idea.elevation_m)!, strong: false } : null,
      durationLabel(idea.duration_min) ? { label: durationLabel(idea.duration_min)!, strong: false } : null,
      idea.difficulty ? { label: difficultyLabels[idea.difficulty], strong: false } : null,
      idea.dogs_ok ? { label: 'Dogs OK', strong: true } : idea.dogs_ok === false ? { label: 'No dogs', strong: false } : null,
    ].filter(Boolean) as { label: string; strong: boolean }[];
  }
  return [
    idea.price_level ? { label: priceLabels[idea.price_level - 1], strong: false } : null,
    idea.needs_booking ? { label: 'Needs booking', strong: true } : null,
    idea.open_late ? { label: 'Open late', strong: false } : null,
    idea.any_location ? { label: 'Any location', strong: false } : null,
  ].filter(Boolean) as { label: string; strong: boolean }[];
}

export function IdeaTags({ idea }: { idea: Parameters<typeof ideaTagLabels>[0] }) {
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
