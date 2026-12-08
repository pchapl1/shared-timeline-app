import { StyleSheet } from 'react-native';

import { colors } from '@/theme/colors';
import { themed } from '@/theme/scheme';
import { cardSurface } from '@/theme/surfaces';
import { radius } from '@/theme/radius';
import { spacing } from '@/theme/spacing';

export const gatheringStyles = themed(() => StyleSheet.create({
  card: {
    padding: spacing.md,
    borderRadius: radius.lg,
    ...cardSurface,
    marginBottom: spacing.md,
    gap: 10,
  },

  cardLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.7,
    textTransform: 'uppercase',
    color: colors.textSubtle,
  },

  big: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.text,
  },

  text: {
    fontSize: 15,
    color: colors.text,
  },

  muted: {
    fontSize: 13,
    color: colors.textMuted,
  },

  subtle: {
    fontSize: 12,
    color: colors.textSubtle,
  },

  link: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.primary,
  },

  // RSVP
  rsvpRow: {
    flexDirection: 'row',
    gap: 8,
  },

  rsvpButton: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 12,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceMuted,
  },

  rsvpText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
  },

  rsvpTextOn: {
    color: colors.textInverse,
  },

  groupRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  person: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },

  inviteRow: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
  },

  input: {
    flex: 1,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceMuted,
    color: colors.text,
    fontSize: 15,
  },

  smallButton: {
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: radius.md,
    backgroundColor: colors.primary,
  },

  smallButtonText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textInverse,
  },

  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft,
    marginBottom: spacing.md,
  },

  // Bringing
  slotHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 6,
  },

  slotName: {
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    color: colors.primary,
  },

  item: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },

  itemWho: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },

  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },

  stepperButton: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceMuted,
  },

  // Polls
  pollOption: {
    paddingVertical: 8,
  },

  pollTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },

  pollBar: {
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.surfaceMuted,
    marginTop: 6,
    overflow: 'hidden',
  },

  pollFill: {
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.primary,
  },

  pollMine: {
    fontWeight: '700',
    color: colors.primary,
  },

  // Run of the day
  step: {
    flexDirection: 'row',
    gap: 14,
  },

  stepRail: {
    alignItems: 'center',
    width: 14,
  },

  stepDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: colors.primary,
    shadowColor: colors.primary,
    shadowOpacity: 0.8,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 0 },
  },

  stepLine: {
    width: 2,
    flex: 1,
    backgroundColor: colors.accent,
    opacity: 0.6,
  },

  stepBody: {
    flex: 1,
    paddingBottom: 18,
  },

  stepTime: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primary,
  },

  stepTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
  },
}));
