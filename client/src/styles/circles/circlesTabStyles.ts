import { StyleSheet } from 'react-native';

import { brand, colors, withAlpha } from '@/theme/colors';
import { themed } from '@/theme/scheme';
import { cardSurface } from '@/theme/surfaces';
import { fonts } from '@/theme/typography';

export const circlesTabStyles = themed(() => StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { paddingTop: 56, paddingHorizontal: 20, paddingBottom: 180 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 },
  title: { fontSize: 30, fontFamily: fonts.bold, color: colors.text },
  plus: {
    width: 42, height: 42, borderRadius: 21, backgroundColor: colors.primary,
    alignItems: 'center', justifyContent: 'center',
  },

  card: { borderRadius: 22, overflow: 'hidden', ...cardSurface, marginBottom: 12 },
  cover: { height: 136, justifyContent: 'flex-end' },
  coverImage: { ...StyleSheet.absoluteFillObject },
  coverFade: { ...StyleSheet.absoluteFillObject, backgroundColor: withAlpha(brand.night, 0.35) },
  coverBottom: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', padding: 16 },
  name: { fontSize: 22, fontFamily: fonts.bold, color: colors.onImage },
  latest: { fontSize: 12, color: withAlpha(brand.white, 0.8), marginTop: 1 },
  meta: { fontSize: 12, color: colors.textSubtle, paddingHorizontal: 16, paddingVertical: 10 },

  faces: { flexDirection: 'row' },
  face: {
    width: 28, height: 28, borderRadius: 14, borderWidth: 2, borderColor: colors.surface,
    alignItems: 'center', justifyContent: 'center', overflow: 'hidden',
  },
  faceText: { fontSize: 12, fontFamily: fonts.bold, color: colors.onImage },

  solo: {
    flexDirection: 'row', alignItems: 'center', gap: 14, ...cardSurface,
    borderRadius: 20, padding: 14, marginBottom: 12,
  },
  soloTitle: { fontSize: 16, fontFamily: fonts.bold, color: colors.text },
  soloMeta: { fontSize: 12, color: colors.textSubtle },

  archivedLink: { textAlign: 'center', fontSize: 13, color: colors.textSubtle, paddingVertical: 14 },
  archivedLabel: { fontSize: 12, fontFamily: fonts.bold, color: colors.textSubtle, letterSpacing: 0.6, marginTop: 8, marginBottom: 8 },

  intro: { fontSize: 15, color: colors.textMuted, marginBottom: 16 },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  tile: {
    width: '47.5%', ...cardSurface, borderRadius: 20, padding: 16,
    
  },
  tileEmoji: { fontSize: 30 },
  tileTitle: { fontSize: 16, fontFamily: fonts.bold, color: colors.text, marginTop: 6 },
  tileMeta: { fontSize: 12, color: colors.textSubtle },
  foot: { fontSize: 12, color: colors.textSubtle, textAlign: 'center', marginTop: 18 },
  codeLink: { fontSize: 14, fontFamily: fonts.bold, color: colors.primary, textAlign: 'center', marginTop: 14 },
}));
