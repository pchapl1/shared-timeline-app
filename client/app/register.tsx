import { useState } from 'react';
import { ActivityIndicator, Text, TouchableOpacity } from 'react-native';
import { router } from 'expo-router';

import { useAuth } from '@/context/AuthContext';
import { AuthShell } from '@/components/auth/AuthShell';
import { AuthField } from '@/components/auth/AuthField';
import { SunsetFill } from '@/components/ui/SunsetFill';
import { authStyles as styles } from '@/styles/authStyles';
import { colors } from '@/theme/colors';
import { LoadingDots } from '@/components/ui/loading';

// The server answers a bad sign-up with {field: ["reason"]}; show the first one.
function firstError(data: any): string | null {
  if (!data || typeof data !== 'object') return null;
  for (const value of Object.values(data)) {
    if (Array.isArray(value) && typeof value[0] === 'string') return value[0];
    if (typeof value === 'string') return value;
  }
  return null;
}

export default function RegisterScreen() {
  const { register } = useAuth();

  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleRegister() {
    if (busy) return;
    if (!username.trim() || !email.trim() || !password) {
      setMessage('Fill in a username, your email and a password.');
      return;
    }
    setBusy(true);
    setMessage('');
    try {
      await register({ username: username.trim(), email: email.trim(), password });
      // New people land on Circles: invites waiting for them show at the top,
      // with quick-start tiles underneath (Phillip, Dec 9: it used to jump
      // straight to New circle, even when someone had invited them).
      router.replace('/(tabs)/circles');
    } catch (error: any) {
      setMessage(
        error?.response
          ? firstError(error.response.data) ?? 'Couldn’t create your account.'
          : 'Couldn’t reach Timelines. Check your connection and try again.'
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthShell title="Start your timeline">
      <AuthField
        label="USERNAME"
        placeholder="philchaplin"
        value={username}
        onChangeText={setUsername}
        textContentType="username"
        autoComplete="username-new"
      />

      <AuthField
        label="EMAIL"
        placeholder="you@example.com"
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        textContentType="emailAddress"
        autoComplete="email"
      />

      <AuthField
        label="PASSWORD"
        placeholder="Password"
        password
        value={password}
        onChangeText={setPassword}
        textContentType="newPassword"
        autoComplete="new-password"
        returnKeyType="go"
        onSubmitEditing={handleRegister}
      />

      <TouchableOpacity style={styles.button} onPress={handleRegister} activeOpacity={0.85} disabled={busy}>
        <SunsetFill />
        {busy ? <LoadingDots /> : <Text style={styles.buttonText}>Create account</Text>}
      </TouchableOpacity>

      {message ? <Text style={styles.message}>{message}</Text> : null}

      <TouchableOpacity style={styles.switchButton} onPress={() => router.replace('/login')} activeOpacity={0.8}>
        <Text style={styles.switchText}>
          Already have an account? <Text style={styles.switchTextStrong}>Log in</Text>
        </Text>
      </TouchableOpacity>
    </AuthShell>
  );
}
