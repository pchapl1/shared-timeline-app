import { StyleSheet } from 'react-native';

import { brand, colors, withAlpha } from '@/theme/colors';
import { themed } from '@/theme/scheme';
import { radius } from '@/theme/radius';
import { spacing } from '@/theme/spacing';
import { fonts } from '@/theme/typography';

export const circleHeaderStyles = themed(() => StyleSheet.create({
  container: {
    marginBottom: spacing.sm,
  },

  cover: {
    height: 210,
    overflow: 'hidden',
  },

  coverImage: {
    position: 'absolute',
    width: '100%',
    height: '100%',
  },

  topActions: {
    position: 'absolute',
    top: 54,
    left: 20,
    right: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },

  topIconButton: {
    width: 40,
    height: 40,
    borderRadius: radius.full,
    backgroundColor: withAlpha(brand.night, 0.45),
    alignItems: 'center',
    justifyContent: 'center',
  },

  identity: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 14,
    paddingHorizontal: 20,
    marginTop: -44,
  },

  avatarRing: {
    width: 92,
    height: 92,
    borderRadius: 46,
    borderWidth: 4,
    borderColor: colors.background,
    backgroundColor: colors.background,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },

  mainAvatarImage: {
    width: 84,
    height: 84,
    borderRadius: 42,
  },

  // Starts below the cover so the name never sits on the photo.
  nameBlock: {
    flex: 1,
    marginTop: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },

  title: {
    flex: 1,
    fontSize: 26,
    fontFamily: fonts.bold,
    color: colors.text,
  },

  inviteLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },

  inviteText: {
    fontSize: 14,
    fontFamily: fonts.semibold,
    color: colors.primary,
  },

  statsRow: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 20,
    marginTop: spacing.md,
    marginBottom: spacing.sm,
  },

  statCard: {
    flex: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 16,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.cardEdge,
  },

  statValue: {
    fontSize: 22,
    fontFamily: fonts.bold,
    color: colors.primary,
  },

  statLabel: {
    fontSize: 12,
    color: colors.textSubtle,
  },

  compactContainer: {
    marginBottom: spacing.md,
  },

  compactTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    marginBottom: spacing.md,
  },

  compactTitle: {
    flex: 1,
    textAlign: 'right',
  },

}));
