import { Stack } from 'expo-router';

import { colors } from '@/theme/colors';

export default function VisasLayout() {
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }} />
  );
}
