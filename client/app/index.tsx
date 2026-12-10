import { Redirect, router } from 'expo-router';

import { ImageBackground, View } from 'react-native';

import { AppButton } from '@/components/ui/AppButton';
import { AppText } from '@/components/ui/AppText';

import { useAuth } from '@/context/AuthContext';
import { welcomeStyles as styles } from '@/styles/welcomeStyles';
import {colors} from '@/theme/colors'

export default function Index() {
  const { tokens, isLoading } = useAuth();

  if (isLoading) {
    return null;
  }

  if (tokens) {
    return <Redirect href="/(tabs)/circles" />;
  }

  return (
    <ImageBackground
      source={require('../assets/images/welcome-bg.jpg')}
      style={styles.container}
      resizeMode="cover"
      accessibilityLabel="Timelines: a glowing path winding through sunset hills"
    >
      <View style={styles.spacer} />

      <View style={styles.panel}>
        <AppText variant="hero" style={styles.title}>
          Your story, together.
        </AppText>

        <AppText
          variant="body"
          color={colors.textMuted}
          style={styles.subtitle}
        >
          Trips, milestones and everyday moments with the people who
          matter most, all on one timeline.
        </AppText>

        <AppButton
          title="Get Started"
          style={styles.primaryButton}
          onPress={() => router.push('/register')}
        />

        <AppButton
          title="I already have an account"
          variant="ghost"
          onPress={() => router.push('/login')}
        />
      </View>
    </ImageBackground>
  );
}
