import { StyleSheet } from 'react-native';

import { brand, colors, withAlpha } from '@/theme/colors';
import { themed } from '@/theme/scheme';
import { fonts } from '@/theme/typography';

// Memory page, photo first (Dec 8).
export const memoryDetailStyles = themed(() => StyleSheet.create({
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },

  topBar: {
    position: 'absolute',
    top: 54,
    left: 20,
    right: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },

  roundButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: withAlpha(brand.night, 0.45),
  },

  dots: {
    position: 'absolute',
    bottom: 14,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
  },

  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: withAlpha(brand.white, 0.5),
  },

  dotOn: {
    backgroundColor: brand.white,
  },

  body: {
    paddingHorizontal: 20,
    paddingTop: 16,
  },

  kicker: {
    fontSize: 13,
    color: colors.textSubtle,
  },

  title: {
    fontSize: 28,
    fontFamily: fonts.bold,
    color: colors.text,
    marginTop: 2,
    marginBottom: 10,
  },

  byRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },

  byText: {
    flex: 1,
    fontSize: 14,
    color: colors.textMuted,
  },

  story: {
    fontSize: 16,
    lineHeight: 24,
    color: colors.text,
  },

  actions: {
    flexDirection: 'row',
    gap: 22,
    marginTop: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: colors.border,
  },

  action: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },

  actionText: {
    fontSize: 15,
    fontFamily: fonts.semibold,
    color: colors.textMuted,
  },

  comment: {
    flexDirection: 'row',
    gap: 10,
    paddingVertical: 12,
  },

  commentWho: {
    fontSize: 14,
    fontFamily: fonts.semibold,
    color: colors.text,
  },

  commentWhen: {
    fontSize: 12,
    fontFamily: fonts.regular,
    color: colors.textSubtle,
  },

  commentText: {
    fontSize: 15,
    color: colors.text,
    marginTop: 2,
  },

  commentDelete: {
    fontSize: 12,
    color: colors.danger,
  },

  composer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 10,
    marginTop: 8,
  },

  composerInput: {
    flex: 1,
    minHeight: 46,
    maxHeight: 120,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 23,
    fontSize: 15,
    fontFamily: fonts.regular,
    color: colors.text,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },

  send: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
  },
}));
