import { StyleSheet } from 'react-native';

import { colors } from '@/theme/colors';
import { themed } from '@/theme/scheme';
import { cardSurface } from '@/theme/surfaces';
import { fonts } from '@/theme/typography';

export const weatherStyles = themed(() => StyleSheet.create({
  card: { ...cardSurface, borderRadius: 20, padding: 16 },
  label: { fontSize: 11, fontFamily: fonts.bold, letterSpacing: 0.7, color: colors.textSubtle },
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  title: { fontSize: 17, fontFamily: fonts.semibold, color: colors.text },
  big: { fontSize: 30, fontFamily: fonts.bold, color: colors.text },
  body: { fontSize: 14, fontFamily: fonts.regular, color: colors.textMuted, lineHeight: 20 },
  meta: { fontSize: 12, fontFamily: fonts.regular, color: colors.textSubtle },
  link: { fontSize: 14, fontFamily: fonts.semibold, color: colors.primary },

  strip: { flexDirection: 'row', marginTop: 12 },
  stripDay: { width: 52, alignItems: 'center', gap: 3 },
  stripName: { fontSize: 12, fontFamily: fonts.medium, color: colors.textSubtle },
  stripHi: { fontSize: 15, fontFamily: fonts.semibold, color: colors.text },
  stripLo: { fontSize: 12, fontFamily: fonts.regular, color: colors.textSubtle },
  usual: { opacity: 0.55 },
  stripPicked: { backgroundColor: colors.surfaceMuted, borderRadius: 14 },
  detail: { marginTop: 12, borderRadius: 16, padding: 12, backgroundColor: colors.surfaceMuted },
  hourCell: { width: 48, alignItems: 'center', gap: 3 },
  hourName: { fontSize: 11, fontFamily: fonts.medium, color: colors.textSubtle },
  hourTemp: { fontSize: 14, fontFamily: fonts.semibold, color: colors.text },
  hourRain: { fontSize: 11, fontFamily: fonts.medium, color: colors.rain },
  hourDry: { fontSize: 11, fontFamily: fonts.medium, color: 'transparent' },

  divider: { height: 1, backgroundColor: colors.border, marginVertical: 12 },
  mark: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 12 },
  markText: { fontSize: 12, color: colors.textSubtle },

  chip: {
    flexDirection: 'row', alignItems: 'center', gap: 5, alignSelf: 'flex-start',
    backgroundColor: colors.surfaceMuted, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5,
  },
  chipText: { fontSize: 13, fontFamily: fonts.medium, color: colors.text },

  stopLine: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 3 },
  stopText: { fontSize: 12, fontFamily: fonts.regular, color: colors.textSubtle },
  stopWet: { color: colors.rain },

  tip: {
    flexDirection: 'row', gap: 10, alignItems: 'flex-start', borderRadius: 14, padding: 12, marginTop: 8,
    backgroundColor: colors.rainTint, borderWidth: 1, borderColor: colors.rainEdge,
  },
  tipText: { flex: 1, fontSize: 13, fontFamily: fonts.regular, color: colors.text, lineHeight: 18 },
  tipActions: { flexDirection: 'row', gap: 16, marginTop: 8 },
  tipAction: { fontSize: 13, fontFamily: fonts.semibold, color: colors.primary },

  good: { marginTop: 8, borderRadius: 14, padding: 12, backgroundColor: colors.surfaceMuted },
  goodTitle: { fontSize: 12, fontFamily: fonts.bold, letterSpacing: 0.4, color: colors.textSubtle, marginBottom: 4 },
  goodRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 7 },
  goodName: { flex: 1, fontSize: 14, fontFamily: fonts.medium, color: colors.text },
  goodAdd: { fontSize: 13, fontFamily: fonts.semibold, color: colors.primary },

  input: {
    backgroundColor: colors.surfaceMuted, borderWidth: 1, borderColor: colors.border, borderRadius: 14,
    paddingHorizontal: 14, paddingVertical: 11, fontSize: 15, fontFamily: fonts.regular, color: colors.text, marginTop: 8,
  },
  warn: {
    flexDirection: 'row', gap: 10, alignItems: 'flex-start', borderRadius: 14, padding: 12, marginTop: 12,
    backgroundColor: colors.rainTint, borderWidth: 1, borderColor: colors.rainEdge,
  },

  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 10 },
  tile: { ...cardSurface, borderRadius: 18, padding: 14, flexBasis: '47%', flexGrow: 1, gap: 4 },
  tileBig: { fontSize: 22, fontFamily: fonts.bold, color: colors.text, marginTop: 4 },
}));
