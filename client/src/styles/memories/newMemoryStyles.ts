import { StyleSheet } from 'react-native';

import { brand, colors, withAlpha } from '@/theme/colors';
import { themed } from '@/theme/scheme';
import { fonts } from '@/theme/typography';

export const newMemoryStyles = themed(() => StyleSheet.create({
  page: { paddingHorizontal: 20, paddingTop: 56, paddingBottom: 60 },
  cancel: { flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start' },
  cancelText: { fontSize: 15, color: colors.textMuted },
  title: { fontSize: 32, fontFamily: fonts.bold, color: colors.text, marginTop: 10, marginBottom: 16 },

  photos: { gap: 10, paddingBottom: 6 },
  photo: { width: 108, height: 108, borderRadius: 16 },
  addPhoto: {
    alignItems: 'center', justifyContent: 'center', gap: 4,
    borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.border, backgroundColor: colors.surface,
  },
  addPhotoText: { fontSize: 13, color: colors.textSubtle },
  removePhoto: {
    position: 'absolute', top: 6, right: 6, width: 22, height: 22, borderRadius: 11,
    alignItems: 'center', justifyContent: 'center', backgroundColor: withAlpha(brand.night, 0.6),
  },

  factRow: {
    flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 13,
    borderBottomWidth: 1, borderBottomColor: colors.border,
  },
  factText: { flex: 1, fontSize: 16, color: colors.text },
  factHint: { fontSize: 12, color: colors.textSubtle },

  label: { fontSize: 13, color: colors.textSubtle, marginTop: 16, marginBottom: 6 },
  input: {
    minHeight: 48, paddingHorizontal: 16, paddingVertical: 12, borderRadius: 16,
    fontSize: 16, fontFamily: fonts.regular, color: colors.text,
    backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border,
  },

  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, borderWidth: 1,
    borderColor: colors.border, backgroundColor: colors.surface, maxWidth: 220,
  },
  chipOn: { backgroundColor: colors.text, borderColor: colors.text },
  chipText: { fontSize: 14, color: colors.textMuted },
  chipTextOn: { fontFamily: fonts.semibold, color: colors.background },

  save: { marginTop: 28, overflow: 'hidden', borderRadius: 999, paddingVertical: 16, alignItems: 'center' },
}));
