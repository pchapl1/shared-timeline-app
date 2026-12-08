import { StyleSheet } from 'react-native';

import { colors } from '@/theme/colors';
import { themed } from '@/theme/scheme';
import { cardSurface } from '@/theme/surfaces';
import { radius } from '@/theme/radius';
import { shadows } from '@/theme/shadows';
import { spacing } from '@/theme/spacing';

export const memoryDetailStyles = themed(() => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },

  scrollContent: {
    paddingBottom: spacing.xxxl,
  },

  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },

  heroSection: {
    position: 'relative',
    backgroundColor: colors.surfaceMuted,
  },

  backButton: {
    position: 'absolute',
    top: spacing.lg,
    left: spacing.lg,
    zIndex: 10,
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.sm,
  },

  heroImage: {
    width: '100%',
    height: 220,
  },

  photoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    padding: spacing.sm,
    paddingTop: spacing.xxxl,
  },

  gridImageWrapper: {
    width: '49%',
    height: 180,
    borderRadius: radius.lg,
    overflow: 'hidden',
    backgroundColor: colors.surfaceMuted,
  },

  gridImage: {
    width: '100%',
    height: '100%',
  },

  photoCountBadge: {
    position: 'absolute',
    right: spacing.lg,
    bottom: spacing.lg,
    backgroundColor: colors.modalButton,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.full,
  },

  imagePlaceholder: {
    height: 280,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceMuted,
  },

  content: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
  },

  memoryCard: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xl,
    paddingBottom: spacing.md,
  },

  creatorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginBottom: spacing.lg,
  },

  creatorText: {
    flex: 1,
  },

  title: {
    marginBottom: spacing.sm,
  },

  locationRow: {
    marginTop: spacing.xs,
  },

  memoryActions: {
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: spacing.md,
  },

  inlineActionButton: {
    backgroundColor: colors.primarySoft,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.full,
  },

  inlineDangerButton: {
    backgroundColor: colors.dangerSoft,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.full,
  },

  section: {
    marginTop: spacing.lg,
  },

  description: {
    lineHeight: 26,
  },

  commentCard: {
    marginBottom: spacing.md,
    padding: spacing.md,
  },

  commentHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },

  commentHeaderText: {
    flex: 1,
  },

  commentContent: {
    lineHeight: 20,
  },

  deleteCommentButton: {
    alignSelf: 'flex-start',
    marginTop: spacing.sm,
  },

  emptyComments: {
    alignItems: 'center',
    gap: spacing.xs,
    marginTop: spacing.sm,
    marginBottom: spacing.lg,
  },

  commentComposer: {
    minHeight: 0,
    marginTop: spacing.md,
    ...cardSurface,
    borderRadius: radius.lg,
    padding: spacing.md,
  },

  commentInput: {
    minHeight: 20,
    color: colors.text,
    fontSize: 16,
    lineHeight: 20,
    marginBottom: spacing.sm,
  },

  sendButton: {
    alignSelf: 'flex-end',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
  },
}));