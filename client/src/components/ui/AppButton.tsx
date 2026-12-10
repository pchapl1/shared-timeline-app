import {
  TouchableOpacity,
  TouchableOpacityProps,
  ViewStyle,
} from 'react-native';

import { AppText } from './AppText';
import { LoadingDots } from './loading';
import { SunsetFill } from './SunsetFill';

import { colors } from '@/theme/colors';
import { radius } from '@/theme/radius';

type Variant =
  | 'primary'
  | 'secondary'
  | 'ghost';

type Props = TouchableOpacityProps & {
  title: string;
  variant?: Variant;
  // Busy saving: shows bouncing dots instead of the label, and can't be tapped.
  loading?: boolean;
  style?: ViewStyle | ViewStyle[];
};

export function AppButton({
  title,
  variant = 'primary',
  style,
  loading = false,
  ...props
}: Props) {
  const buttonStyles = {
    primary: {
      backgroundColor: colors.primary,
    },

    secondary: {
      backgroundColor: colors.surfaceMuted,
      borderWidth: 1,
      borderColor: colors.border,
    },

    ghost: {
      backgroundColor: 'transparent',
    },
  };

  const textColor =
    variant === 'primary'
      ? colors.textInverse
      : colors.text;

  return (
    <TouchableOpacity
      activeOpacity={0.85}
      {...props}
      disabled={props.disabled || loading}
      accessibilityState={{ busy: loading, disabled: !!(props.disabled || loading) }}
      style={[
        {
          minHeight: 52,
          borderRadius: radius.lg,
          justifyContent: 'center',
          alignItems: 'center',
          paddingHorizontal: 20,
          overflow: 'hidden',
        },
        buttonStyles[variant],
        style,
      ]}
    >
      {variant === 'primary' && <SunsetFill />}
      {loading ? (
        <LoadingDots color={textColor} />
      ) : (
        <AppText
          variant="bodyStrong"
          color={textColor}
        >
          {title}
        </AppText>
      )}
    </TouchableOpacity>
  );
}