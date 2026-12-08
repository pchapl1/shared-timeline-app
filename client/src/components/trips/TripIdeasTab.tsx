// Trip ideas: ranked by hearts, with faces of who hearted, a map view,
// "Near you now" during the trip, and done ideas tucked at the bottom.

import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { Check, Heart, Navigation, Plus } from 'lucide-react-native';

import { AppText } from '@/components/ui/AppText';
import { SunsetFill } from '@/components/ui/SunsetFill';
import { IdeaFaces, IdeaTags } from '@/components/trips/IdeaBits';
import { IdeasMap } from '@/components/trips/IdeasMap';
import { PollsSection } from '@/components/trips/PollsSection';
import { ideaCategories } from '@/components/trips/tripPlanningMeta';
import { useNearbyIdeas } from '@/hooks/trips/useNearbyIdeas';
import { colors } from '@/theme/colors';
import { tripPageStyles as styles } from '@/styles/trips/tripPageStyles';
import { ideaStyles } from '@/styles/trips/ideaStyles';
import { formatDistance } from '@/utils/trips/itinerary';
import { openDirections } from '@/utils/trips/openPlace';

import type { TripIdea, TripIdeaCategory } from '@/types/trip';

type Props = {
  tripId: number;
  ideas: TripIdea[];
  duringTrip: boolean;
  center: { latitude: number; longitude: number } | null;
  onAdd: () => void;
  onOpen: (idea: TripIdea) => void;
  onToggleHeart: (idea: TripIdea) => void;
};

function IdeaRow({
  idea,
  onOpen,
  onToggleHeart,
}: {
  idea: TripIdea;
  onOpen: () => void;
  onToggleHeart: () => void;
}) {
  const meta = ideaCategories[idea.category] ?? ideaCategories.other;
  const Icon = meta.icon;
  const hearted = idea.hearted_by_me;
  const done = !!idea.done_at;
  const details = [meta.label, idea.place_name].filter(Boolean).join(' · ');

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint="Opens the idea"
      style={[styles.row, done && ideaStyles.rowDone]}
      onPress={onOpen}
    >
      <View style={[styles.rowIcon, { backgroundColor: meta.tint }]}>
        <Icon size={24} strokeWidth={1.6} color={colors.onImage} />
        {done && (
          <View style={ideaStyles.doneBadge}>
            <Check size={13} strokeWidth={3} color={colors.textInverse} />
          </View>
        )}
      </View>

      <View style={styles.rowText}>
        <AppText style={styles.rowTitle} numberOfLines={2}>
          {idea.title}
        </AppText>
        <AppText style={styles.rowMeta} numberOfLines={1}>
          {details}
          {idea.comment_count
            ? ` · ${idea.comment_count} comment${idea.comment_count === 1 ? '' : 's'}`
            : ''}
        </AppText>
        <IdeaTags idea={idea} />
      </View>

      <View style={ideaStyles.heartColumn}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={hearted ? 'Remove your heart' : 'Heart this idea'}
          accessibilityState={{ selected: hearted }}
          hitSlop={8}
          onPress={onToggleHeart}
        >
          <Heart
            size={22}
            strokeWidth={1.8}
            color={hearted ? colors.accent : colors.textSubtle}
            fill={hearted ? colors.accent : 'transparent'}
          />
        </Pressable>
        <IdeaFaces people={idea.hearted_by} />
      </View>
    </Pressable>
  );
}

export function TripIdeasTab({ tripId, ideas, duringTrip, center, onAdd, onOpen, onToggleHeart }: Props) {
  const [view, setView] = useState<'list' | 'map'>('list');
  const [filter, setFilter] = useState<TripIdeaCategory | 'all'>('all');
  const { nearby } = useNearbyIdeas(ideas, duringTrip);

  const categoriesPresent = (Object.keys(ideaCategories) as TripIdeaCategory[]).filter((key) =>
    ideas.some((idea) => idea.category === key)
  );

  const visible = ideas.filter((idea) => filter === 'all' || idea.category === filter);
  // Most-hearted first, so what you both want floats to the top.
  const open = visible
    .filter((idea) => !idea.done_at)
    .sort((a, b) => b.heart_count - a.heart_count);
  const done = visible.filter((idea) => idea.done_at);

  return (
    <View style={styles.section}>
      <View style={ideaStyles.toolbar}>
        <AppText style={ideaStyles.toolbarHint}>
          {ideas.length === 0
            ? 'Places to eat, drink and see'
            : `${ideas.length} ${ideas.length === 1 ? 'idea' : 'ideas'} · most hearts first`}
        </AppText>
        {ideas.length > 0 && (
          <View style={ideaStyles.viewToggle}>
            {(['list', 'map'] as const).map((key) => {
              const active = view === key;
              return (
                <Pressable
                  key={key}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: active }}
                  hitSlop={8}
                  onPress={() => setView(key)}
                >
                  <AppText style={[ideaStyles.viewToggleText, active && ideaStyles.viewToggleTextActive]}>
                    {key === 'list' ? 'List' : 'Map'}
                  </AppText>
                </Pressable>
              );
            })}
          </View>
        )}
      </View>

      {nearby.length > 0 && (
        <View style={ideaStyles.nearCard}>
          <AppText style={ideaStyles.nearTitle}>Near you now</AppText>
          {nearby.map(({ idea, meters, point, moreNearby }) => (
            <Pressable
              key={idea.id}
              accessibilityRole="button"
              accessibilityHint="Opens directions"
              style={ideaStyles.nearRow}
              onPress={() => openDirections(point, idea.title)}
            >
              <Navigation size={18} strokeWidth={1.8} color={colors.primary} />
              <View style={{ flex: 1 }}>
                <AppText style={ideaStyles.nearName} numberOfLines={1}>
                  {idea.title}
                </AppText>
                <AppText style={ideaStyles.nearMeta}>
                  {formatDistance(meters)} away
                  {moreNearby > 0 ? ` · closest of ${moreNearby + 1} nearby` : ''}
                </AppText>
              </View>
            </Pressable>
          ))}
        </View>
      )}

      <PollsSection tripId={tripId} />

      {ideas.length === 0 ? (
        <View style={styles.empty}>
          <AppText style={styles.emptyTitle}>No ideas yet</AppText>
          <AppText style={styles.emptyText}>
            Search for places to eat, drink and see, or share them here from Maps, Chrome or
            Instagram.
          </AppText>
        </View>
      ) : (
        <>
          {categoriesPresent.length > 1 && (
            <View style={styles.chips}>
              {(['all', ...categoriesPresent] as const).map((key) => {
                const selected = key === filter;
                return (
                  <Pressable
                    key={key}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    style={[styles.chip, selected && styles.chipSelected]}
                    onPress={() => setFilter(key)}
                  >
                    <AppText style={[styles.chipText, selected && styles.chipTextSelected]}>
                      {key === 'all' ? 'All' : ideaCategories[key].label}
                    </AppText>
                  </Pressable>
                );
              })}
            </View>
          )}

          {view === 'map' ? (
            <IdeasMap ideas={visible} center={center} onOpen={onOpen} />
          ) : (
            <>
              {open.map((idea) => (
                <IdeaRow
                  key={idea.id}
                  idea={idea}
                  onOpen={() => onOpen(idea)}
                  onToggleHeart={() => onToggleHeart(idea)}
                />
              ))}

              {done.length > 0 && (
                <>
                  <AppText style={ideaStyles.groupLabel}>Done ({done.length})</AppText>
                  {done.map((idea) => (
                    <IdeaRow
                      key={idea.id}
                      idea={idea}
                      onOpen={() => onOpen(idea)}
                      onToggleHeart={() => onToggleHeart(idea)}
                    />
                  ))}
                </>
              )}
            </>
          )}
                </>
      )}

      <Pressable accessibilityRole="button" style={ideaStyles.addMain} onPress={onAdd}>
        <SunsetFill />
        <Plus size={18} strokeWidth={2.4} color={colors.textInverse} />
        <AppText style={ideaStyles.addMainText}>Add an idea</AppText>
      </Pressable>
    </View>
  );
}
