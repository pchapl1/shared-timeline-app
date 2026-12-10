import { StyleSheet } from 'react-native';

import { colors } from '@/theme/colors';
import { themed } from '@/theme/scheme';
import { cardSurface } from '@/theme/surfaces';
import { radius } from '@/theme/radius';
import { spacing } from '@/theme/spacing';

export const shareStyles = themed(() => StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
    paddingTop: 64,
    paddingHorizontal: 20,
  },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },

  title: {
    fontSize: 28,
    fontWeight: '700',
    color: colors.text,
  },

  preview: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft,
    marginBottom: spacing.lg,
  },

  previewTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
  },

  previewLink: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 2,
  },

  list: {
    gap: 10,
    paddingBottom: 60,
  },

  trip: {
    padding: spacing.md,
    borderRadius: radius.lg,
    ...cardSurface,
    gap: 4,
  },

  tripTitle: {
    fontSize: 17,
    fontWeight: '600',
    color: colors.text,
  },

  muted: {
    fontSize: 13,
    color: colors.textSubtle,
  },
}));
