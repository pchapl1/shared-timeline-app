// src/styles/bottomTabBarStyles.ts

import { StyleSheet } from 'react-native';

import { colors } from '@/theme/colors';
import { themed } from '@/theme/scheme';
import { cardSurface } from '@/theme/surfaces';
import { radius } from '@/theme/radius';
import { shadows } from '@/theme/shadows';
import { spacing } from '@/theme/spacing';
import { fonts } from '@/theme/typography';

export const bottomTabBarStyles = themed(() => StyleSheet.create({
  wrapper: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingTop: 10,
    paddingBottom: 28,
    paddingHorizontal: 8,
    backgroundColor: colors.background,
  },

  bar: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },

  path: {
    position: 'absolute',
    left: 0,
    top: 0,
  },

  tabItem: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
  },

  stop: {
    width: 46,
    height: 46,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },

  activeStop: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
    shadowColor: colors.primary,
    shadowOpacity: 0.9,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 0 },
    elevation: 8,
  },

  label: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.textSubtle,
  },

  activeLabel: {
    fontWeight: '700',
    color: colors.text,
  },

  // The + : a bigger sunset stop in the middle of the path.
  plus: {
    width: 54,
    height: 54,
    marginTop: -4,
    borderRadius: radius.full,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    borderWidth: 3,
    borderColor: colors.background,
  },

  menuBack: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    marginLeft: -4,
    marginBottom: spacing.md,
  },

  memoryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    borderRadius: radius.lg,
    overflow: 'hidden',
    marginBottom: spacing.xs,
  },

  memoryIcon: {
    backgroundColor: 'rgba(255,255,255,0.22)',
  },

  onSunset: {
    color: colors.textInverse,
  },

  modalBackdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: colors.overlay,
  },

  createMenu: {
    marginHorizontal: spacing.lg,
    marginBottom: 110,
    paddingTop: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.lg,
    borderRadius: 28,
    ...cardSurface,
  },

  createMenuHandle: {
    width: 42,
    height: 5,
    borderRadius: radius.full,
    backgroundColor: colors.border,
    alignSelf: 'center',
    marginBottom: spacing.md,
  },

  createMenuTitle: {
    fontSize: 18,
    lineHeight: 24,
    fontFamily: fonts.bold,
    color: colors.text,
    marginBottom: spacing.md,
  },

  createMenuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },

  createMenuIcon: {
    width: 44,
    height: 44,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primarySoft,
    marginRight: spacing.md,
  },

  createMenuText: {
    flex: 1,
  },

  createMenuItemTitle: {
    fontSize: 16,
    lineHeight: 21,
    fontFamily: fonts.bold,
    color: colors.text,
  },

  createMenuItemSubtitle: {
    fontSize: 13,
    lineHeight: 18,
    fontFamily: fonts.medium,
    color: colors.textSubtle,
    marginTop: 2,
  },
}));