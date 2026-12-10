import { StyleSheet } from 'react-native';

import { colors } from '@/theme/colors';
import { themed } from '@/theme/scheme';
import { radius } from '@/theme/radius';
import { spacing } from '@/theme/spacing';
import { fonts } from '@/theme/typography';

export const addGatheringStyles = themed(() => StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },

  content: {
    paddingTop: 60,
    paddingHorizontal: 20,
    paddingBottom: 200,
  },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: spacing.lg,
  },

  heading: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.text,
  },

  titleInput: {
    fontSize: 28,
    fontWeight: '700',
    fontFamily: fonts.bold,
    color: colors.text,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },

  label: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textMuted,
    marginTop: spacing.lg,
    marginBottom: 8,
  },

  hint: {
    fontSize: 12,
    color: colors.textSubtle,
    marginBottom: 8,
  },

  row: {
    flexDirection: 'row',
    gap: 10,
  },

  field: {
    flex: 1,
    paddingHorizontal: 14,
    paddingVertical: 14,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.border,
    fontSize: 15,
    fontFamily: fonts.regular,
  },

  note: {
    minHeight: 80,
    color: colors.text,
    textAlignVertical: 'top',
  },

  fieldText: {
    fontSize: 15,
    color: colors.text,
  },

  placeholder: {
    fontSize: 15,
    color: colors.textSubtle,
  },

  person: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 9,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },

  face: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },

  faceText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.onImage,
  },

  check: {
    width: 24,
    height: 24,
    borderRadius: 7,
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },

  checkOn: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },

  addGuest: {
    paddingHorizontal: 18,
    justifyContent: 'center',
    borderRadius: radius.md,
    backgroundColor: colors.primary,
  },

  addGuestText: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.textInverse,
  },
}));
