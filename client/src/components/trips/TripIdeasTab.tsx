import { Alert, Pressable, View } from 'react-native';

import { Heart, Plus } from 'lucide-react-native';

import { AppText } from '@/components/ui/AppText';
import { ideaCategories } from '@/components/trips/tripPlanningMeta';
import { colors } from '@/theme/colors';
import { tripPageStyles as styles } from '@/styles/trips/tripPageStyles';

import type { TripIdea } from '@/types/trip';

type Props = {
  ideas: TripIdea[];
  onAdd: () => void;
  onToggleHeart: (idea: TripIdea) => void;
  onDelete: (idea: TripIdea) => void;
};

export function TripIdeasTab({ ideas, onAdd, onToggleHeart, onDelete }: Props) {
  // Most-hearted first, so what you both want floats to the top.
  const sorted = [...ideas].sort((a, b) => b.heart_count - a.heart_count);

  function confirmDelete(idea: TripIdea) {
    Alert.alert('Remove idea', `Remove "${idea.title}"?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: () => onDelete(idea) },
    ]);
  }

  return (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <AppText style={styles.sectionHint}>
          Heart the ones you want to do.
        </AppText>
        <Pressable accessibilityRole="button" style={styles.addButton} onPress={onAdd}>
          <Plus size={16} strokeWidth={2.4} color={colors.textInverse} />
          <AppText style={styles.addButtonText}>Add idea</AppText>
        </Pressable>
      </View>

      {sorted.length === 0 ? (
        <View style={styles.empty}>
          <AppText style={styles.emptyTitle}>No ideas yet</AppText>
          <AppText style={styles.emptyText}>
            Add places to eat, things to see, anything you might want to do.
          </AppText>
        </View>
      ) : (
        sorted.map((idea) => {
          const meta = ideaCategories[idea.category] ?? ideaCategories.other;
          const Icon = meta.icon;
          const hearted = idea.hearted_by_me;
          const heartColor = idea.heart_count > 1 || hearted ? colors.accent : colors.textSubtle;
          const details = [meta.label, idea.place_name].filter(Boolean).join(' · ');

          return (
            <Pressable
              key={idea.id}
              style={styles.row}
              onLongPress={() => confirmDelete(idea)}
            >
              <View style={[styles.rowIcon, { backgroundColor: meta.tint }]}>
                <Icon size={24} strokeWidth={1.6} color={colors.onImage} />
              </View>

              <View style={styles.rowText}>
                <AppText style={styles.rowTitle} numberOfLines={2}>
                  {idea.title}
                </AppText>
                <AppText style={styles.rowMeta} numberOfLines={1}>
                  {details} · {idea.created_by_username}
                </AppText>
              </View>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel={hearted ? 'Remove your heart' : 'Heart this idea'}
                accessibilityState={{ selected: hearted }}
                style={styles.heartButton}
                onPress={() => onToggleHeart(idea)}
              >
                <Heart
                  size={20}
                  strokeWidth={1.8}
                  color={heartColor}
                  fill={hearted ? colors.accent : 'transparent'}
                />
                <AppText style={[styles.heartCount, { color: heartColor }]}>
                  {idea.heart_count}
                </AppText>
              </Pressable>
            </Pressable>
          );
        })
      )}
    </View>
  );
}
