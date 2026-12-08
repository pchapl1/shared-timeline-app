import { StyleSheet } from 'react-native';

import { colors } from '@/theme/colors';
import { themed } from '@/theme/scheme';
import { radius } from '@/theme/radius';
import { spacing } from '@/theme/spacing';

export const itineraryStyles = themed(() => StyleSheet.create({
  filterRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },

  modeButton: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radius.full,
    backgroundColor: colors.surface,
    marginLeft: 'auto',
  },

  modeText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textMuted,
  },

  dayHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.lg,
  },

  dayActions: {
    flexDirection: 'row',
    gap: 6,
  },

  dayAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.border,
  },

  dayActionOn: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },

  dayActionText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.primary,
  },

  dayActionTextOn: {
    color: colors.textInverse,
  },

  stopIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
  },

  travel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingLeft: 14,
    paddingTop: 8,
  },

  travelText: {
    fontSize: 12,
    color: colors.textSubtle,
  },

  moveButtons: {
    gap: 4,
  },

  moveButton: {
    width: 32,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceMuted,
  },

  moveDisabled: {
    opacity: 0.3,
  },
}));
