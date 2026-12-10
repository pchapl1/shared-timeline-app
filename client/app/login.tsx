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

export default function LoginScreen() {
  const { login } = useAuth();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleLogin() {
    if (busy) return;
    if (!username.trim() || !password) {
      setMessage('Enter your email or username and your password.');
      return;
    }
    setBusy(true);
    setMessage('');
    try {
      await login({ username: username.trim(), password });
      router.replace('/(tabs)/circles');
    } catch (error: any) {
      // No response at all means the phone couldn't reach the server.
      setMessage(
        error?.response
          ? 'That email, username or password doesn’t match.'
          : 'Couldn’t reach Timelines. Check your connection and try again.'
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthShell title="Welcome back">
      <AuthField
        label="EMAIL OR USERNAME"
        placeholder="you@example.com"
        value={username}
        onChangeText={setUsername}
        keyboardType="email-address"
        textContentType="username"
        autoComplete="username"
        returnKeyType="next"
      />

      <AuthField
        label="PASSWORD"
        placeholder="Password"
        password
        value={password}
        onChangeText={setPassword}
        textContentType="password"
        autoComplete="current-password"
        returnKeyType="go"
        onSubmitEditing={handleLogin}
      />

      <TouchableOpacity style={styles.button} onPress={handleLogin} activeOpacity={0.85} disabled={busy}>
        <SunsetFill />
        {busy ? <LoadingDots /> : <Text style={styles.buttonText}>Log in</Text>}
      </TouchableOpacity>

      {message ? <Text style={styles.message}>{message}</Text> : null}

      <TouchableOpacity style={styles.switchButton} onPress={() => router.replace('/register')} activeOpacity={0.8}>
        <Text style={styles.switchText}>
          New here? <Text style={styles.switchTextStrong}>Create an account</Text>
        </Text>
      </TouchableOpacity>
    </AuthShell>
  );
}
