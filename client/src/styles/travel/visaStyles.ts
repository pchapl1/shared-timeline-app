import { StyleSheet } from 'react-native';

import { colors } from '@/theme/colors';
import { themed } from '@/theme/scheme';
import { cardSurface } from '@/theme/surfaces';
import { fonts } from '@/theme/typography';

export const visaStyles = themed(() => StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { paddingTop: 60, paddingHorizontal: 20, paddingBottom: 160 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 18 },
  heading: { fontSize: 26, fontFamily: fonts.bold, color: colors.text, flex: 1 },
  intro: { fontSize: 14, color: colors.textMuted, fontFamily: fonts.regular, marginBottom: 14, lineHeight: 20 },

  card: { ...cardSurface, borderRadius: 20, padding: 16, marginBottom: 12 },
  label: {
    fontSize: 11, fontFamily: fonts.bold, letterSpacing: 0.7, color: colors.textSubtle, marginBottom: 8,
  },
  big: { fontSize: 22, fontFamily: fonts.bold, color: colors.text },
  title: { fontSize: 15, fontFamily: fonts.semibold, color: colors.text },
  meta: { fontSize: 12, fontFamily: fonts.regular, color: colors.textSubtle, marginTop: 2 },
  body: { fontSize: 14, fontFamily: fonts.regular, color: colors.textMuted, lineHeight: 20 },
  bold: { fontFamily: fonts.bold, color: colors.text },
  note: { fontSize: 12, fontFamily: fonts.regular, color: colors.textSubtle, marginTop: 8, lineHeight: 17 },
  link: { fontSize: 14, fontFamily: fonts.semibold, color: colors.primary, paddingVertical: 8 },

  ringWrap: { alignItems: 'center' },
  ringCenter: { position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, alignItems: 'center', justifyContent: 'center' },
  ringNumber: { fontFamily: fonts.bold, color: colors.text },
  ringCaption: { fontSize: 12, fontFamily: fonts.regular, color: colors.textSubtle },

  row: {
    flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 11,
    borderBottomWidth: 1, borderBottomColor: colors.border,
  },
  rowLast: { borderBottomWidth: 0 },
  rowText: { flex: 1 },

  badge: { alignItems: 'center', justifyContent: 'center' },
  badgeText: { fontFamily: fonts.bold, color: colors.text },

  pill: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 },
  pillText: { fontSize: 11, fontFamily: fonts.bold },

  soft: { backgroundColor: colors.surfaceMuted, borderRadius: 14, padding: 12, marginTop: 12 },
  warn: {
    flexDirection: 'row', gap: 10, alignItems: 'flex-start', borderRadius: 14, padding: 12,
    marginTop: 12, backgroundColor: colors.dangerSoft,
  },
  caution: { backgroundColor: colors.caution },
  warnText: { flex: 1, fontSize: 13, fontFamily: fonts.regular, color: colors.text, lineHeight: 18 },

  barTrack: { height: 7, borderRadius: 9, backgroundColor: colors.surfaceMuted, marginTop: 7, marginBottom: 5, overflow: 'hidden' },
  barFill: { height: 7, borderRadius: 9 },
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },

  navRow: {
    flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12,
    borderBottomWidth: 1, borderBottomColor: colors.border,
  },
  navIcon: { width: 42, height: 42, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },

  button: {
    overflow: 'hidden',
    backgroundColor: colors.primary, borderRadius: 18, paddingVertical: 14, alignItems: 'center', marginTop: 12,
  },
  buttonText: { fontSize: 15, fontFamily: fonts.bold, color: colors.textInverse },
  ghostButton: {
    borderWidth: 1, borderColor: colors.border, borderRadius: 18, paddingVertical: 13, alignItems: 'center', marginTop: 10,
  },
  ghostText: { fontSize: 15, fontFamily: fonts.semibold, color: colors.text },

  input: {
    backgroundColor: colors.surfaceMuted, borderWidth: 1, borderColor: colors.border, borderRadius: 16,
    paddingHorizontal: 16, paddingVertical: 13, fontSize: 15, fontFamily: fonts.regular, color: colors.text, marginBottom: 10,
  },
  inputRow: { flexDirection: 'row', gap: 10 },
  field: {
    flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.surfaceMuted,
    borderWidth: 1, borderColor: colors.border, borderRadius: 16, paddingHorizontal: 14, paddingVertical: 13, marginBottom: 10,
  },
  fieldText: { fontSize: 15, fontFamily: fonts.regular, color: colors.text },
  fieldPlaceholder: { color: colors.textSubtle },

  check: { width: 24, height: 24, borderRadius: 7, alignItems: 'center', justifyContent: 'center' },
  checkOn: { backgroundColor: colors.primary },
  checkOff: { borderWidth: 2, borderColor: colors.border },

  sheetBackdrop: { flex: 1, backgroundColor: colors.overlay, justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: colors.surface, borderTopLeftRadius: 28, borderTopRightRadius: 28,
    paddingHorizontal: 20, paddingTop: 14, paddingBottom: 40, maxHeight: '85%',
  },
  grabber: { width: 42, height: 5, borderRadius: 9, backgroundColor: colors.border, alignSelf: 'center', marginBottom: 14 },
  sheetTitle: { fontSize: 20, fontFamily: fonts.bold, color: colors.text, marginBottom: 14 },
}));
