// Type in an invite code from a friend.

import { useState } from 'react';
import { TextInput, View } from 'react-native';
import { router } from 'expo-router';

import { AppButton } from '@/components/ui/AppButton';
import { AppText } from '@/components/ui/AppText';
import { BackLink } from '@/components/me/PageBits';
import { meStyles as styles } from '@/styles/me/meStyles';
import { colors } from '@/theme/colors';

export default function JoinWithCode() {
  const [code, setCode] = useState('');
  const clean = code.replace(/[^A-Za-z0-9]/g, '').toUpperCase();
  return (
    <View style={styles.page}>
      <View style={styles.pageContent}>
        <BackLink label="Circles" />
        <AppText style={styles.pageTitle}>Join a circle</AppText>
        <AppText style={[styles.note, { marginBottom: 14, marginTop: 0 }]}>
          Enter the 8-letter code from the invite link someone sent you.
        </AppText>
        <TextInput
          value={code}
          onChangeText={setCode}
          autoCapitalize="characters"
          autoCorrect={false}
          placeholder="ABCD2345"
          placeholderTextColor={colors.textSubtle}
          style={[styles.input, { fontSize: 22, letterSpacing: 4, textAlign: 'center' }]}
          maxLength={12}
        />
        <AppButton
          title="Continue"
          disabled={clean.length < 6}
          onPress={() => router.push({ pathname: '/join/[code]', params: { code: clean } })}
        />
      </View>
    </View>
  );
}
