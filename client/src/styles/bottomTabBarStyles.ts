// src/styles/bottomTabBarStyles.ts

import { StyleSheet } from 'react-native';

import { colors } from '@/theme/colors';
import { themed } from '@/theme/scheme';
import { cardSurface } from '@/theme/surfaces';
import { radius } from '@/theme/radius';
import { shadows } from '@/theme/shadows';
import { spacing } from '@/theme/spacing';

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

  createButton: {
    position: 'absolute',
    right: 20,
    bottom: 118,
    width: 56,
    height: 56,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.text,
    zIndex: 2,
    ...shadows.md,
  },

  modalBackdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: colors.overlay,
  },

  createMenu: {
    marginHorizontal: spacing.lg,
    marginBottom: 100,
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
    fontWeight: '800',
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
    fontWeight: '800',
    color: colors.text,
  },

  createMenuItemSubtitle: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textSubtle,
    marginTop: 2,
  },
}));