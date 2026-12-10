import { StyleSheet } from 'react-native';

import { brand, colors, withAlpha } from '@/theme/colors';
import { themed } from '@/theme/scheme';
import { fonts } from '@/theme/typography';

export const importPhotosStyles = themed(() => StyleSheet.create({
  kicker: { fontSize: 13, fontFamily: fonts.semibold, color: colors.primary, marginTop: 14, letterSpacing: 0.3 },
  lead: { fontSize: 15, lineHeight: 21, color: colors.textMuted, marginBottom: 18 },

  pickTile: {
    height: 190, borderRadius: 22, alignItems: 'center', justifyContent: 'center', gap: 8,
    borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.border, backgroundColor: colors.surface,
  },
  pickTitle: { fontSize: 17, fontFamily: fonts.semibold, color: colors.text },
  pickHint: { fontSize: 14, color: colors.textSubtle, textAlign: 'center', paddingHorizontal: 30 },

  summary: {
    flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14, borderRadius: 18, marginBottom: 6,
    backgroundColor: withAlpha(brand.orange, 0.1), borderWidth: 1, borderColor: withAlpha(brand.orange, 0.25),
  },
  summaryText: { flex: 1, fontSize: 14, lineHeight: 20, color: colors.text },
  summaryLink: { fontSize: 14, fontFamily: fonts.semibold, color: colors.primary },

  sectionTitle: { fontSize: 13, color: colors.textSubtle, marginTop: 22, marginBottom: 10 },

  day: {
    borderRadius: 20, padding: 14, marginBottom: 12,
    backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border,
  },
  dayTop: { flexDirection: 'row', alignItems: 'baseline', gap: 8 },
  dayDate: { fontSize: 17, fontFamily: fonts.bold, color: colors.text },
  dayCount: { flex: 1, fontSize: 13, color: colors.textSubtle },
  dayPlace: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2, marginBottom: 10 },
  dayPlaceText: { fontSize: 13, color: colors.textMuted },
  thumbs: { gap: 6 },
  thumb: { width: 64, height: 64, borderRadius: 12 },
  thumbX: {
    position: 'absolute', top: 3, right: 3, width: 18, height: 18, borderRadius: 9,
    alignItems: 'center', justifyContent: 'center', backgroundColor: withAlpha(brand.night, 0.6),
  },
  dayInput: {
    marginTop: 10, minHeight: 42, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 14,
    fontSize: 15, fontFamily: fonts.regular, color: colors.text,
    backgroundColor: colors.background, borderWidth: 1, borderColor: colors.border,
  },
  pets: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10 },
  pet: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999,
    borderWidth: 1, borderColor: colors.border, backgroundColor: colors.background,
  },
  petOn: { backgroundColor: colors.text, borderColor: colors.text },
  petText: { fontSize: 13, color: colors.textMuted },
  petTextOn: { fontFamily: fonts.semibold, color: colors.background },

  merge: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 4, marginTop: -4, marginBottom: 8 },
  mergeText: { fontSize: 13, fontFamily: fonts.semibold, color: colors.textMuted },

  aside: {
    borderRadius: 18, padding: 14, marginTop: 6,
    borderWidth: 1, borderStyle: 'dashed', borderColor: colors.border,
  },
  asideTitle: { fontSize: 15, fontFamily: fonts.semibold, color: colors.text },
  asideText: { fontSize: 13, color: colors.textSubtle, marginTop: 2, marginBottom: 10 },
  asideLink: { fontSize: 14, fontFamily: fonts.semibold, color: colors.primary, marginTop: 10 },

  saveText: { fontSize: 16, fontFamily: fonts.bold, color: colors.textInverse },
  progress: { fontSize: 13, color: colors.textSubtle, textAlign: 'center', marginTop: 10 },
}));
