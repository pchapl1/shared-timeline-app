// Card look (Phillip's colour pick, Dec 8: "lifted" cards).
// Spread `...cardSurface` into a card's style instead of setting its
// background, border and shadow by hand.

import { colors } from './colors';
import { themed } from './scheme';

export const cardSurface = themed(() => ({
  backgroundColor: colors.surface,
  borderWidth: 1,
  borderColor: colors.cardEdge,
  shadowColor: colors.shadow,
  shadowOffset: { width: 0, height: 6 },
  shadowOpacity: colors.cardShadowOpacity,
  shadowRadius: 14,
  elevation: 3,
}));
