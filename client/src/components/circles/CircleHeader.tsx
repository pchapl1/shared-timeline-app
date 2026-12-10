import { TouchableOpacity, View } from 'react-native';
import { Photo as Image } from '@/components/ui/Photo';

import { router } from 'expo-router';
import { ChevronLeft, MoreHorizontal, Plus, UserPlus } from 'lucide-react-native';
import { showAddMenu } from '@/utils/ui/addMenu';
import { differenceInYears, format, parseISO } from 'date-fns';

import { CircleTabs, type CircleTab } from '@/components/circles/CircleTabs';
import { AppText } from '@/components/ui/AppText';
import { Avatar } from '@/components/ui/Avatar';
import { BackButton } from '@/components/ui/BackButton';

import { brand, colors } from '@/theme/colors';
import { circleGradient } from '@/utils/circles/circleLook';

import { circleHeaderStyles as styles } from '@/styles/circles/circleHeaderStyles';

import type { Circle } from '@/types/circle';

type Props = {
  circle: Circle;
  activeTab: CircleTab;
  onChangeTab: (tab: CircleTab) => void;
  variant?: 'full' | 'compact';
  lastActivityText?: string;
};

export function CircleHeader({
  circle,
  activeTab,
  onChangeTab,
  lastActivityText,
  variant = 'full',
}: Props) {
  function goBackToCircles() {
    router.push('/(tabs)/circles');
  }

  function goToInvite() {
    router.push({
      pathname: '/circles/[id]/invite',
      params: { id: String(circle.id) },
    });
  }

  function goToSettings() {
    router.push({
      pathname: '/circles/[id]/edit',
      params: { id: String(circle.id) },
    });
  }

  if (variant === 'compact') {
    return (
      <View style={styles.compactContainer}>
        <View style={styles.compactTopRow}>
          <BackButton
            onPress={goBackToCircles}
            showLabel={false}
            color={colors.text}
          />

          <AppText
            variant="h3"
            numberOfLines={1}
            style={styles.compactTitle}
          >
            {circle.name}
          </AppText>
        </View>

        <CircleTabs
          activeTab={activeTab}
          onChangeTab={onChangeTab}
        />
      </View>
    );
  }

  const id = String(circle.id);
  // The page's round + (Phillip's pick, Dec 9): what you can add to this circle.
  const showAdd = () =>
    showAddMenu(`Add to ${circle.name}`, [
      { label: 'A memory', onPress: () => router.push({ pathname: '/circles/[id]/add-memory', params: { id } }) },
      { label: 'A trip', onPress: () => router.push({ pathname: '/circles/[id]/add-trip', params: { id } }) },
      { label: 'A gathering', onPress: () => router.push({ pathname: '/circles/[id]/add-gathering', params: { id } }) },
      { label: 'A house-sit', onPress: () => router.push({ pathname: '/circles/[id]/add-housesit', params: { id } }) },
    ]);

  const coverUrl = circle.latest_memory?.photo_url || circle.cover_photo;
  const since = circle.start_date ? parseISO(circle.start_date) : null;
  const years = since ? differenceInYears(new Date(), since) : 0;
  const togetherValue = !since ? '–' : years >= 1 ? `${years} ${years === 1 ? 'yr' : 'yrs'}` : format(since, 'MMM yyyy');
  const togetherLabel = !since ? 'together' : years >= 1 ? 'together' : 'since';
  const stats: [string, string][] = [
    [String(circle.memory_count ?? 0), circle.memory_count === 1 ? 'memory' : 'memories'],
    [String(circle.trip_count ?? 0), circle.trip_count === 1 ? 'plan' : 'plans'],
    [togetherValue, togetherLabel],
  ];

  // Cover photo (the latest memory), the circle's own photo overlapping it,
  // the name, and three stat cards. Matches the Me tab (Phillip's pick C).
  return (
    <View style={styles.container}>
      <View style={[styles.cover, { backgroundColor: circleGradient(circle.id) }]}>
        {coverUrl ? (
          <Image source={{ uri: coverUrl }} style={styles.coverImage} resizeMode="cover" />
        ) : null}

        <View style={styles.topActions}>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Back to circles"
            style={styles.topIconButton}
            activeOpacity={0.85}
            onPress={goBackToCircles}
          >
            <ChevronLeft size={22} strokeWidth={2} color={brand.white} />
          </TouchableOpacity>

          <View style={{ flexDirection: 'row', gap: 10 }}>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={`Add to ${circle.name}`}
              style={styles.topIconButton}
              activeOpacity={0.85}
              onPress={showAdd}
            >
              <Plus size={22} strokeWidth={2} color={brand.white} />
            </TouchableOpacity>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel="Circle settings"
              style={styles.topIconButton}
              activeOpacity={0.85}
              onPress={goToSettings}
            >
              <MoreHorizontal size={20} strokeWidth={2.2} color={brand.white} />
            </TouchableOpacity>
          </View>
        </View>
      </View>

      <View style={styles.identity}>
        <View style={styles.avatarRing}>
          {circle.avatar ? (
            <Image source={{ uri: circle.avatar }} style={styles.mainAvatarImage} resizeMode="cover" />
          ) : (
            <Avatar label={circle.name} size={84} />
          )}
        </View>
        <View style={styles.nameBlock}>
          <AppText style={styles.title} numberOfLines={2}>{circle.name}</AppText>
          <TouchableOpacity accessibilityRole="button" onPress={goToInvite} hitSlop={10} style={styles.inviteLink}>
            <UserPlus size={15} color={colors.primary} />
            <AppText style={styles.inviteText}>Invite</AppText>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.statsRow}>
        {stats.map(([value, label]) => (
          <View key={label} style={styles.statCard}>
            <AppText style={styles.statValue}>{value}</AppText>
            <AppText style={styles.statLabel}>{label}</AppText>
          </View>
        ))}
      </View>

      <CircleTabs activeTab={activeTab} onChangeTab={onChangeTab} />
    </View>
  );
}
