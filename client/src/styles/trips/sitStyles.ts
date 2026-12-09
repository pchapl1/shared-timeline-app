import { StyleSheet } from 'react-native';

import { colors, withAlpha } from '@/theme/colors';
import { themed } from '@/theme/scheme';
import { fonts } from '@/theme/typography';

export const sitStyles = themed(() => StyleSheet.create({
  // Shared bits
  card: {
    marginHorizontal: 20,
    marginTop: 14,
    padding: 16,
    borderRadius: 20,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cardTitle: { fontSize: 13, fontFamily: fonts.semibold, color: colors.textSubtle, marginBottom: 10 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  hint: { fontSize: 13, lineHeight: 18, color: colors.textSubtle },
  link: { fontSize: 14, fontFamily: fonts.semibold, color: colors.primary },

  // Arrive / leave
  whenRow: { marginBottom: 12 },
  whenLabel: { fontSize: 13, fontFamily: fonts.semibold, color: colors.textSubtle, marginBottom: 6 },
  whenChips: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8 },
  whenChip: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 999,
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.border,
  },
  whenChipText: { fontSize: 15, lineHeight: 20, fontFamily: fonts.medium, color: colors.text },
  whenChipOpen: { borderStyle: 'dashed', backgroundColor: 'transparent' },
  whenChipOpenText: { color: colors.textMuted },
  whenClear: { fontSize: 13, color: colors.textSubtle },

  // The dates card on the sit page
  dates: { flexDirection: 'row', gap: 12 },
  dateCol: { flex: 1 },
  dateLabel: { fontSize: 12, fontFamily: fonts.semibold, color: colors.textSubtle, marginBottom: 2 },
  dateDay: { fontSize: 17, lineHeight: 22, fontFamily: fonts.bold, color: colors.text },
  dateTime: { fontSize: 14, lineHeight: 19, color: colors.textMuted, marginTop: 2 },
  dateTimeOpen: { color: colors.warning },
  editHint: { fontSize: 12, color: colors.textSubtle, marginTop: 10 },

  // Status
  statusBar: {
    marginHorizontal: 20,
    marginTop: 14,
    padding: 14,
    borderRadius: 18,
    backgroundColor: colors.warningTint,
    borderWidth: 1,
    borderColor: withAlpha(colors.warning, 0.4),
  },
  statusText: { fontSize: 14, lineHeight: 19, color: colors.text },
  statusButtons: { flexDirection: 'row', gap: 8, marginTop: 10, flexWrap: 'wrap' },
  smallButton: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  smallButtonText: { fontSize: 14, fontFamily: fonts.semibold, color: colors.text },
  smallButtonPrimary: { backgroundColor: colors.primary, borderColor: colors.primary },
  smallButtonPrimaryText: { color: colors.textInverse },

  // People
  parentRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  parentAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  parentInitial: { fontSize: 17, fontFamily: fonts.bold, color: colors.primary },
  parentName: { fontSize: 16, lineHeight: 21, fontFamily: fonts.semibold, color: colors.text },

  // Pets
  pets: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  pet: { width: 70, alignItems: 'center' },
  petFace: {
    width: 64,
    height: 64,
    borderRadius: 32,
    overflow: 'hidden',
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  petAdd: { borderStyle: 'dashed', backgroundColor: 'transparent' },
  petImage: { width: '100%', height: '100%' },
  petName: { fontSize: 14, lineHeight: 18, fontFamily: fonts.semibold, color: colors.text, marginTop: 6, textAlign: 'center' },
  petDetails: { fontSize: 11, lineHeight: 14, color: colors.textSubtle, textAlign: 'center' },

  // Photos
  photoStrip: { gap: 8, paddingRight: 4 },
  photo: { width: 96, height: 96, borderRadius: 14, overflow: 'hidden', backgroundColor: colors.surfaceMuted },
  photoAdd: {
    width: 96,
    height: 96,
    borderRadius: 14,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  photoAddText: { fontSize: 12, color: colors.textMuted, textAlign: 'center' },

  // Notes
  note: { flexDirection: 'row', gap: 10, paddingVertical: 10, borderTopWidth: 1, borderTopColor: colors.border },
  noteFirst: { borderTopWidth: 0, paddingTop: 0 },
  noteFace: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  noteFaceText: { fontSize: 12, fontFamily: fonts.bold, color: colors.onImage },
  noteText: { fontSize: 15, lineHeight: 21, color: colors.text },
  noteMeta: { fontSize: 12, color: colors.textSubtle, marginTop: 2 },
  noteInputRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, marginTop: 10 },
  noteInput: {
    flex: 1,
    minHeight: 42,
    maxHeight: 120,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.border,
    color: colors.text,
    fontSize: 15,
  },
  noteSend: {
    height: 42,
    paddingHorizontal: 16,
    borderRadius: 14,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  noteSendText: { fontSize: 15, fontFamily: fonts.semibold, color: colors.textInverse },

  // Add a sit
  shotsButton: {
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.primary,
    backgroundColor: colors.primaryTint,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginBottom: 18,
  },
  shotsTitle: { fontSize: 16, lineHeight: 21, fontFamily: fonts.semibold, color: colors.text },
  shotsText: { fontSize: 13, lineHeight: 18, color: colors.textMuted, marginTop: 2 },
  shots: { flexDirection: 'row', gap: 8, marginBottom: 14 },
  shot: { width: 56, height: 100, borderRadius: 8, overflow: 'hidden', backgroundColor: colors.surfaceMuted },
  filled: { borderColor: colors.primary },
  petEditRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 12 },
  speciesChip: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  keepRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 },

  // Calendar
  calHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 },
  calMonth: { fontSize: 20, lineHeight: 26, fontFamily: fonts.bold, color: colors.text },
  calArrow: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface },
  calWeek: { flexDirection: 'row' },
  calDow: { flex: 1, textAlign: 'center', fontSize: 11, fontFamily: fonts.semibold, color: colors.textSubtle, marginBottom: 6 },
  calCell: { flex: 1, height: 50, padding: 2 },
  calDay: { flex: 1, borderRadius: 10, alignItems: 'center', paddingTop: 5, backgroundColor: colors.surface },
  calDayText: { fontSize: 13, lineHeight: 16, fontFamily: fonts.medium, color: colors.text },
  calToday: { borderWidth: 2, borderColor: colors.text },
  calDots: { flexDirection: 'row', gap: 2, marginTop: 4 },
  calDot: { width: 6, height: 6, borderRadius: 3 },
  calLegend: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 10 },
  calLegendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  calLegendText: { fontSize: 12, color: colors.textMuted },
  calList: { marginTop: 14, gap: 8 },
  calPlan: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: 14,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  calPlanBar: { width: 5, alignSelf: 'stretch', borderRadius: 3 },
  calPlanTitle: { fontSize: 15, lineHeight: 20, fontFamily: fonts.semibold, color: colors.text },
  calPlanMeta: { fontSize: 13, lineHeight: 17, color: colors.textMuted },

  // Planner
  planNights: { fontSize: 34, lineHeight: 40, fontFamily: fonts.bold, color: colors.text },
  gap: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  gapText: { fontSize: 15, lineHeight: 20, color: colors.text },
  gapNights: { fontSize: 13, fontFamily: fonts.semibold, color: colors.success },
  sitRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  sitIcon: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surfaceMuted },
  sitTitle: { fontSize: 15, lineHeight: 20, fontFamily: fonts.semibold, color: colors.text },
  sitMeta: { fontSize: 13, lineHeight: 17, color: colors.textMuted },
  badge: { paddingHorizontal: 9, paddingVertical: 3, borderRadius: 999 },
  badgeText: { fontSize: 11, lineHeight: 14, fontFamily: fonts.bold },
}));

export function sitStatusColors(status: string | undefined) {
  if (status === 'applied') return { bg: colors.warningTint, fg: colors.warning, label: 'Applied' };
  if (status === 'declined') return { bg: colors.dangerSoft, fg: colors.danger, label: 'Declined' };
  return { bg: withAlpha(colors.success, 0.16), fg: colors.success, label: 'Confirmed' };
}
