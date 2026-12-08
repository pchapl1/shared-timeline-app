// src/styles/bottomTabBarStyles.ts

import { StyleSheet } from 'react-native';

import { colors } from '@/theme/colors';
import { radius } from '@/theme/radius';
import { shadows } from '@/theme/shadows';
import { spacing } from '@/theme/spacing';

export const bottomTabBarStyles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 24,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },

  capsule: {
    flex: 1,
    height: 62,
    borderRadius: radius.full,
    backgroundColor: colors.glass,
    borderWidth: 1,
    borderColor: colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
    ...shadows.md,
  },

  tabItem: {
    height: 46,
    minWidth: 46,
    borderRadius: radius.full,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },

  activeTab: {
    paddingHorizontal: 14,
    backgroundColor: colors.primary,
  },

  activeLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textInverse,
  },

  createButton: {
    width: 62,
    height: 62,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.text,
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
    backgroundColor: colors.surface,
    ...shadows.md,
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
});