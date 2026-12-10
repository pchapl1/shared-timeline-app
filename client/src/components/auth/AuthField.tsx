import { useState } from 'react';
import { Pressable, Text, TextInput, View, type TextInputProps } from 'react-native';
import { Eye, EyeOff } from 'lucide-react-native';

import { authStyles as styles } from '@/styles/authStyles';
import { colors } from '@/theme/colors';

type Props = TextInputProps & {
  label: string;
  // Adds a show/hide eye and hides the text until it's tapped.
  password?: boolean;
};

export function AuthField({ label, password, style, ...input }: Props) {
  const [shown, setShown] = useState(false);

  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.inputRow}>
        <TextInput
          placeholderTextColor={colors.textSubtle}
          autoCapitalize="none"
          autoCorrect={false}
          {...input}
          secureTextEntry={password && !shown}
          style={[styles.input, style]}
        />
        {password ? (
          <Pressable
            onPress={() => setShown((s) => !s)}
            hitSlop={12}
            style={styles.eye}
            accessibilityRole="button"
            accessibilityLabel={shown ? 'Hide password' : 'Show password'}
          >
            {shown ? (
              <EyeOff size={20} color={colors.textMuted} strokeWidth={1.75} />
            ) : (
              <Eye size={20} color={colors.textMuted} strokeWidth={1.75} />
            )}
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}
