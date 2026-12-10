// Rows for the Someday list: open items (with a drag handle) and done ones.

import { Pressable, View, type GestureResponderHandlers } from 'react-native';

import { Photo as Image } from '@/components/ui/Photo';
import { Check, GripVertical, Heart } from 'lucide-react-native';
import { format, parseISO } from 'date-fns';

import { AppText } from '@/components/ui/AppText';
import { IdeaFaces } from '@/components/trips/IdeaBits';
import { colors } from '@/theme/colors';
import { somedayStyles as styles } from '@/styles/someday/somedayStyles';
import { somedayCategories } from '@/utils/someday/somedayMeta';

import type { SomedayItem } from '@/types/someday';

export const SOMEDAY_ROW_HEIGHT = 76;

export function SomedayIcon({ item, size = 46 }: { item: SomedayItem; size?: number }) {
  const meta = somedayCategories[item.category] ?? somedayCategories.other;
  const Icon = meta.icon;
  return (
    <View style={[styles.icon, { width: size, height: size, backgroundColor: meta.tint }]}>
      {item.photo_url ? (
        <Image source={{ uri: item.photo_url }} style={{ width: size, height: size }} contentFit="cover" />
      ) : (
        <Icon size={size * 0.48} strokeWidth={1.6} color={colors.onImage} />
      )}
    </View>
  );
}

export function somedayDetails(item: SomedayItem) {
  const meta = somedayCategories[item.category] ?? somedayCategories.other;
  return [
    meta.label,
    item.place_name,
    item.note ? 'Has notes' : null,
    item.comment_count ? `${item.comment_count} comment${item.comment_count === 1 ? '' : 's'}` : null,
  ]
    .filter(Boolean)
    .join(' · ');
}

type RowProps = {
  item: SomedayItem;
  handle?: GestureResponderHandlers;
  dragging?: boolean;
  onOpen: () => void;
  onToggleHeart: () => void;
};

export function SomedayRow({ item, handle, dragging, onOpen, onToggleHeart }: RowProps) {
  const hearted = item.hearted_by_me;
  return (
    <View style={[styles.row, dragging && styles.rowDragging]}>
      <Pressable
        accessibilityRole="button"
        accessibilityHint="Opens it"
        style={styles.rowMain}
        onPress={onOpen}
      >
        <SomedayIcon item={item} />
        <View style={{ flex: 1 }}>
          <AppText style={styles.title} numberOfLines={1}>
            {item.title}
          </AppText>
          <AppText style={styles.meta} numberOfLines={1}>
            {somedayDetails(item)}
          </AppText>
        </View>
      </Pressable>

      <IdeaFaces people={item.hearted_by} />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={hearted ? 'Remove your heart' : 'Heart this'}
        accessibilityState={{ selected: hearted }}
        hitSlop={8}
        style={styles.heart}
        onPress={onToggleHeart}
      >
        <Heart
          size={20}
          strokeWidth={1.8}
          color={hearted ? colors.accent : colors.textSubtle}
          fill={hearted ? colors.accent : 'transparent'}
        />
        <AppText style={[styles.heartCount, hearted && { color: colors.accent }]}>
          {item.heart_count}
        </AppText>
      </Pressable>

      {handle && (
        <View
          {...handle}
          accessibilityLabel="Drag to reorder"
          style={styles.handle}
          hitSlop={8}
        >
          <GripVertical size={20} color={colors.textSubtle} />
        </View>
      )}
    </View>
  );
}

export function SomedayDoneRow({ item, onOpen }: { item: SomedayItem; onOpen: () => void }) {
  const when = item.done_at ? format(parseISO(item.done_at), 'MMM yyyy') : '';
  const detail = [`Done ${when}`, item.memory_title ? `memory: ${item.memory_title}` : null]
    .filter(Boolean)
    .join(' · ');
  return (
    <Pressable accessibilityRole="button" style={styles.row} onPress={onOpen}>
      <View style={styles.rowMain}>
        <SomedayIcon item={item} size={40} />
        <View style={{ flex: 1 }}>
          <AppText style={styles.title} numberOfLines={1}>
            {item.title}
          </AppText>
          <AppText style={styles.meta} numberOfLines={1}>
            {detail}
          </AppText>
        </View>
      </View>
      <Check size={20} strokeWidth={2.6} color={colors.success} />
    </Pressable>
  );
}
