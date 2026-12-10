// Login and Create account share one look (Phillip's pick, Dec 9: "Sunset
// sheet"): the welcome screen's sunset art across the top, the wordmark over
// it below the status bar, and the form on a sheet rising from the bottom.

import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, View, useWindowDimensions } from 'react-native';
import { Photo as Image } from '@/components/ui/Photo';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { authStyles as styles } from '@/styles/authStyles';

type Props = {
  title: string;
  children: ReactNode;
};

export function AuthShell({ title, children }: Props) {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  // About 40% of the screen, never so tall the form drops below the fold.
  const heroHeight = Math.max(240, Math.min(360, Math.round(height * 0.4)));

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        bounces={false}
      >
        <View style={[styles.hero, { height: heroHeight }]}>
          <Image
            source={require('../../../assets/images/welcome-bg.jpg')}
            style={styles.heroImage}
            contentFit="cover"
            contentPosition="top"
            accessibilityLabel="A glowing path winding through sunset hills"
          />
          <View style={styles.heroShade} pointerEvents="none" />
          <View style={[styles.brand, { paddingTop: insets.top + 28 }]}>
            <Text style={styles.wordmark}>timelines</Text>
            <Text style={styles.tagline}>Capture life. Together.</Text>
          </View>
        </View>

        <View style={[styles.sheet, { paddingBottom: insets.bottom + 24 }]}>
          <Text style={styles.title}>{title}</Text>
          {children}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
