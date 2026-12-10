// Photos from the server: a soft sunset wash holds the photo's spot, then
// the picture fades in (Phillip's pick, Dec 10). Local images (logo, icons)
// are passed straight through with no wash. Takes expo-image props, plus
// React Native's resizeMode so it can replace RN's Image as-is.

import { forwardRef } from 'react';
import { StyleSheet, type ImageStyle, type StyleProp } from 'react-native';
import { Image, type ImageProps } from 'expo-image';

import { PHOTO_FADE, photoWash } from './loading';

type Props = ImageProps & {
  resizeMode?: 'cover' | 'contain' | 'stretch' | 'center' | 'repeat';
};

const FIT = { cover: 'cover', contain: 'contain', stretch: 'fill', center: 'none', repeat: 'cover' } as const;

function isRemote(source: ImageProps['source']): boolean {
  if (!source) return false;
  if (typeof source === 'string') return /^https?:/.test(source);
  if (Array.isArray(source)) return source.some((s) => isRemote(s as ImageProps['source']));
  if (typeof source === 'object' && 'uri' in source) return /^https?:/.test(String(source.uri ?? ''));
  return false;
}

export const Photo = forwardRef<Image, Props>(function Photo({ resizeMode, contentFit, transition, style, source, ...rest }, ref) {
  const remote = isRemote(source);
  const fit = contentFit ?? (resizeMode ? FIT[resizeMode] : undefined);
  const flat = StyleSheet.flatten(style as StyleProp<ImageStyle>) ?? {};
  return (
    <Image
      ref={ref}
      source={source}
      contentFit={fit}
      transition={transition ?? (remote ? PHOTO_FADE : undefined)}
      style={remote && flat.backgroundColor === undefined ? [style, { backgroundColor: photoWash() }] : style}
      {...rest}
    />
  );
});
