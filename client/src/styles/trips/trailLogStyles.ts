import { StyleSheet } from 'react-native';

import { brand, colors, withAlpha } from '@/theme/colors';
import { themed } from '@/theme/scheme';
import { fonts } from '@/theme/typography';

export const trailLogStyles = themed(() => StyleSheet.create({
  tileNumber: { fontSize: 26, lineHeight: 34, fontFamily: fonts.bold, color: colors.primary },
  switch: {
    flexDirection: 'row',
    alignSelf: 'flex-start',
    marginTop: 12,
    padding: 3,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  switchItem: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 999 },
  switchItemOn: { backgroundColor: colors.primary },
  switchText: { fontSize: 14, fontFamily: fonts.semibold, color: colors.textMuted },
  switchTextOn: { color: colors.textInverse },
  label: { fontSize: 13, fontFamily: fonts.semibold, color: colors.textSubtle, marginBottom: 8 },
  funCard: {
    marginTop: 16,
    padding: 16,
    borderRadius: 20,
    backgroundColor: withAlpha(brand.teal, 0.14),
    borderWidth: 1,
    borderColor: withAlpha(brand.teal, 0.4),
    gap: 8,
  },
  fun: { fontSize: 15, lineHeight: 22, color: colors.text },
  bars: { flexDirection: 'row', gap: 6, height: 96, alignItems: 'flex-end', justifyContent: 'center' },
  barCol: { flex: 1, maxWidth: 34, alignItems: 'center', height: '100%' },
  barTrack: { flex: 1, width: '100%', justifyContent: 'flex-end' },
  bar: { width: '100%', borderRadius: 4, backgroundColor: brand.teal, minHeight: 3 },
  barEmpty: { backgroundColor: colors.border },
  barLabel: { fontSize: 11, color: colors.textSubtle, marginTop: 4 },
  petRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', paddingVertical: 4 },
  hikeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  hikeIcon: { width: 30, height: 30, borderRadius: 15, backgroundColor: brand.teal, alignItems: 'center', justifyContent: 'center' },
  hikeName: { fontSize: 15, lineHeight: 20, fontFamily: fonts.semibold, color: colors.text },
  memoryTag: { fontSize: 12, fontFamily: fonts.semibold, color: colors.primary },
}));
