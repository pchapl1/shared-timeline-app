// Shared bits for the settings pages: back link, grouped rows.

import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';

import { router } from 'expo-router';
import { ChevronLeft, ChevronRight, type LucideIcon } from 'lucide-react-native';

import { AppText } from '@/components/ui/AppText';
import { colors } from '@/theme/colors';
import { meStyles as styles } from '@/styles/me/meStyles';

export function BackLink({ label }: { label: string }) {
  return (
    <Pressable
      accessibilityRole="button"
      style={styles.back}
      hitSlop={10}
      onPress={() => (router.canGoBack() ? router.back() : router.replace('/profile'))}
    >
      <ChevronLeft size={18} color={colors.textSubtle} />
      <AppText style={styles.backText}>{label}</AppText>
    </Pressable>
  );
}

export function Row({
  icon: Icon,
  title,
  meta,
  danger,
  last,
  right,
  onPress,
}: {
  icon?: LucideIcon;
  title: string;
  meta?: string;
  danger?: boolean;
  last?: boolean;
  right?: ReactNode;
  onPress?: () => void;
}) {
  const color = danger ? colors.danger : colors.textMuted;
  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      disabled={!onPress}
      style={[styles.row, last && styles.rowLast]}
      onPress={onPress}
    >
      {Icon && (
        <View style={styles.rowIcon}>
          <Icon size={18} color={color} />
        </View>
      )}
      <View style={{ flex: 1 }}>
        <AppText style={[styles.rowTitle, danger && { color: colors.danger }]}>{title}</AppText>
        {!!meta && <AppText style={styles.rowMeta}>{meta}</AppText>}
      </View>
      {right ?? (onPress ? <ChevronRight size={18} color={colors.textSubtle} /> : null)}
    </Pressable>
  );
}
