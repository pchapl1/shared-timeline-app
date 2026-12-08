import { StyleSheet } from 'react-native';

import { colors } from '@/theme/colors';
import { themed } from '@/theme/scheme';
import { cardSurface } from '@/theme/surfaces';
import { radius } from '@/theme/radius';
import { shadows } from '@/theme/shadows';
import { spacing } from '@/theme/spacing';

export const inviteMemberStyles = themed(() => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },

  contentContainer: {
    paddingBottom: spacing.xxxl,
  },

  loadingContainer: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },

  header: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xl,
    paddingBottom: spacing.lg,
  },

  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginTop: spacing.lg,
  },

  titleIcon: {
    width: 48,
    height: 48,
    borderRadius: radius.full,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },

  titleContent: {
    flex: 1,
  },

  title: {
    marginBottom: spacing.xs,
  },

  subtitle: {
    maxWidth: 320,
  },

  searchCard: {
    marginHorizontal: spacing.lg,
    marginBottom: spacing.md,
    ...cardSurface,
    borderRadius: radius.xl,
    padding: spacing.lg,
  },

  searchLabel: {
    marginBottom: spacing.sm,
  },

  inputWrap: {
    height: 52,
    borderRadius: radius.lg,
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },

  input: {
    flex: 1,
    color: colors.text,
    fontSize: 16,
  },

  sectionHeader: {
    marginHorizontal: spacing.lg,
    marginBottom: spacing.sm,
  },

  userCard: {
    marginHorizontal: spacing.lg,
    marginBottom: spacing.sm,
    ...cardSurface,
    borderRadius: radius.xl,
    padding: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },

  cardDisabled: {
    opacity: 0.6,
  },

  avatar: {
    width: 42,
    height: 42,
    borderRadius: radius.full,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },

  userInfo: {
    flex: 1,
    gap: 2,
  },

  invitePill: {
    backgroundColor: colors.primarySoft,
    borderRadius: radius.full,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },

  invitedPill: {
    backgroundColor: colors.surfaceMuted,
    borderRadius: radius.full,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderWidth: 1,
    borderColor: colors.border,
  },

  emptyContainer: {
    marginHorizontal: spacing.lg,
    ...cardSurface,
    borderRadius: radius.xl,
    padding: spacing.lg,
    alignItems: 'center',
  },

  emptyText: {
    textAlign: 'center',
  },

  footer: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xl,
    paddingBottom: spacing.xl,
  },

  invitedSection: {
    marginBottom: spacing.lg,
    ...cardSurface,
    borderRadius: radius.xl,
    padding: spacing.md,
  },

  invitedTitle: {
    marginBottom: spacing.sm,
  },

  invitedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm,
  },

  invitedAvatar: {
    width: 34,
    height: 34,
    borderRadius: radius.full,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.sm,
  },

  invitedName: {
    flex: 1,
  },

  doneButton: {
    overflow: 'hidden',
    backgroundColor: colors.primary,
    borderRadius: radius.full,
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.sm,
  },
}));