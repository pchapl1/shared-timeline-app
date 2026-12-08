import { StyleSheet } from 'react-native';

import { brand, colors, withAlpha } from '@/theme/colors';
import { themed } from '@/theme/scheme';
import { radius } from '@/theme/radius';
import { shadows } from '@/theme/shadows';

export const mapPhotoMarkerStyles = themed(() => StyleSheet.create({
  container: {
    alignItems: 'center',
    padding: 8,
  },

  photoRing: {
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: colors.surface,
    borderWidth: 2.5,
    borderColor: colors.text,
    overflow: 'hidden',
    shadowColor: colors.primary,
    shadowOpacity: 0.8,
    shadowRadius: 9,
    shadowOffset: { width: 0, height: 0 },
  },

  countBadge: {
    position: 'absolute',
    right: 0,
    top: 0,
    minWidth: 22,
    height: 22,
    paddingHorizontal: 5,
    borderRadius: 11,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },

  clusterBubbleOnly: {
    width: 44,
    height: 44,
    borderRadius: radius.full,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: colors.surface,
    ...shadows.md,
  },

  selectedPhotoRing: {
    borderColor: colors.primary,
    transform: [{ scale: 1.12 }],
  },

  photo: {
    width: '100%',
    height: '100%',
  },

  placeholder: {
    flex: 1,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },

  pointer: {
    width: 10,
    height: 10,
    backgroundColor: colors.surface,
    transform: [{ rotate: '45deg' }],
    marginTop: -8,
    ...shadows.sm,
  },

  clusterContainer: {
    width: 52,
    height: 52,
    borderRadius: radius.full,
    backgroundColor: withAlpha(colors.primary, 0.16),
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: withAlpha(brand.white, 0.9),
    ...shadows.md,
  },

  clusterBubble: {
    minWidth: 34,
    height: 34,
    paddingHorizontal: 8,
    borderRadius: radius.full,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },

  clusterCountText: {
    color: colors.textInverse,
    fontSize: 14,
    fontWeight: '900',
  },
}));