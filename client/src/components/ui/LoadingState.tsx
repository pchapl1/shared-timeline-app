import { StyleProp, ViewStyle } from 'react-native';

import { LoadingScreen, type SkeletonVariant } from '@/components/ui/loading';

type Props = {
  // Read out by VoiceOver; the screen itself shows a skeleton.
  message?: string;
  variant?: SkeletonVariant;
  style?: StyleProp<ViewStyle>;
};

export function LoadingState({ variant = 'cards', style }: Props) {
  return <LoadingScreen variant={variant} style={style} />;
}
