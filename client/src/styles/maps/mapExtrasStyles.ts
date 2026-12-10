import { StyleSheet } from 'react-native';

import { colors, withAlpha } from '@/theme/colors';
import { themed } from '@/theme/scheme';
import { fonts } from '@/theme/typography';

export const mapExtrasStyles = themed(() => StyleSheet.create({
  top: { position: 'absolute', top: 56, left: 14, right: 14, zIndex: 9, gap: 8 },
  topRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  filterPill: {
    flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, paddingVertical: 12,
    borderRadius: 999, backgroundColor: colors.glass, borderWidth: 1, borderColor: colors.border,
  },
  filterPillText: { flex: 1, fontSize: 14, fontFamily: fonts.semibold, color: colors.text },
  roundButton: {
    width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center',
    backgroundColor: colors.glass, borderWidth: 1, borderColor: colors.border,
  },
  filterRow: {
    flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 13,
    borderBottomWidth: 1, borderBottomColor: colors.border,
  },
  filterDot: { width: 10, height: 10, borderRadius: 5 },
  filterRowText: { flex: 1, fontSize: 16, fontFamily: fonts.regular, color: colors.textMuted },
  filterRowTextOn: { fontFamily: fonts.semibold, color: colors.text },
  chipRow: { gap: 8, paddingRight: 10 },
  chip: {
    paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999, borderWidth: 1,
    borderColor: colors.border, backgroundColor: colors.glass,
  },
  chipOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { fontSize: 13, fontFamily: fonts.medium, color: colors.textMuted },
  chipTextOn: { color: colors.textInverse, fontFamily: fonts.bold },
  pill: {
    flexDirection: 'row', alignItems: 'center', gap: 10, alignSelf: 'flex-start', borderRadius: 16,
    paddingHorizontal: 14, paddingVertical: 9, backgroundColor: colors.glass, borderWidth: 1, borderColor: colors.border,
  },
  pillNumber: { fontSize: 20, fontFamily: fonts.bold, color: colors.primary },
  pillText: { fontSize: 13, fontFamily: fonts.regular, color: colors.textMuted },
  pillLink: { fontSize: 13, fontFamily: fonts.semibold, color: colors.primary },

  // Pins
  dot: { borderWidth: 2, borderColor: colors.text, alignItems: 'center', justifyContent: 'center' },
  dotCount: { fontSize: 11, fontFamily: fonts.bold, color: colors.textInverse },
  wantPin: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: colors.accent,
    backgroundColor: withAlpha(colors.surface, 0.85),
    alignItems: 'center',
    justifyContent: 'center',
  },

  planPin: {
    width: 40, height: 40, borderRadius: 20, backgroundColor: colors.surface, borderWidth: 2.5,
    borderColor: colors.primary, alignItems: 'center', justifyContent: 'center',
  },
  badge: {
    position: 'absolute', right: -7, top: -7, minWidth: 22, height: 22, borderRadius: 11, paddingHorizontal: 5,
    backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center',
  },
  badgeText: { fontSize: 12, fontFamily: fonts.bold, color: colors.textInverse },

  // Time bar
  timeBar: {
    position: 'absolute', left: 14, right: 88, bottom: 122, borderRadius: 18, paddingHorizontal: 16,
    paddingVertical: 12, backgroundColor: colors.glass, borderWidth: 1, borderColor: colors.border,
  },
  years: { flexDirection: 'row', justifyContent: 'space-between' },
  year: { fontSize: 12, fontFamily: fonts.regular, color: colors.textSubtle },
  yearOn: { color: colors.primary, fontFamily: fonts.bold },
  track: { height: 22, justifyContent: 'center', marginTop: 4 },
  trackLine: { height: 6, borderRadius: 9, backgroundColor: colors.surfaceMuted, overflow: 'hidden' },
  trackFill: { height: 6, borderRadius: 9, backgroundColor: colors.primary },
  knob: {
    position: 'absolute', width: 20, height: 20, borderRadius: 10, marginLeft: -10, backgroundColor: colors.primary,
    shadowColor: colors.primary, shadowOpacity: 0.9, shadowRadius: 8, shadowOffset: { width: 0, height: 0 },
  },
  timeFoot: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 4 },
  timeLabel: { fontSize: 13, fontFamily: fonts.regular, color: colors.textMuted },
  play: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 4, paddingLeft: 10 },
  playText: { fontSize: 13, fontFamily: fonts.semibold, color: colors.primary },

  // Settings sheet
  backdrop: { flex: 1, backgroundColor: colors.overlay, justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: colors.surface, borderTopLeftRadius: 28, borderTopRightRadius: 28,
    paddingHorizontal: 20, paddingTop: 14, paddingBottom: 44,
  },
  grabber: { width: 42, height: 5, borderRadius: 9, backgroundColor: colors.border, alignSelf: 'center', marginBottom: 14 },
  sheetTitle: { fontSize: 20, fontFamily: fonts.bold, color: colors.text, marginBottom: 6 },
  label: { fontSize: 11, fontFamily: fonts.bold, letterSpacing: 0.7, color: colors.textSubtle, marginTop: 14, marginBottom: 8 },
  options: { flexDirection: 'row', gap: 10 },
  option: {
    flex: 1, alignItems: 'center', gap: 6, paddingVertical: 12, borderRadius: 16, borderWidth: 1.5,
    borderColor: colors.border, backgroundColor: colors.surfaceMuted,
  },
  optionOn: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  swatch: { width: 44, height: 30, borderRadius: 8 },
  optionText: { fontSize: 13, fontFamily: fonts.semibold, color: colors.text },
}));
