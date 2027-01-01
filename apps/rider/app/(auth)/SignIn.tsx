import { useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { errorText } from '@shared/api';
import { Check, Lock, Mail } from '@shared/icons';
import { useSession } from '@shared/session';
import { useTheme } from '@shared/theme';
import { Button, Field, Screen, T, useStyles } from '@shared/ui';

export default function SignIn() {
  const { color, tone } = useTheme();
  const styles = useStyles();
  const router = useRouter();
  const { top, bottom } = useSafeAreaInsets();
  const { signIn } = useSession();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (!email.trim() || !password) return setError('Enter your email and password');
    setBusy(true);
    setError('');
    try {
      await signIn(email, password);
      router.replace('/HomeScreen');
    } catch (e) {
      setError(errorText(e, 'Could not sign you in. Please try again.'));
      setBusy(false);
    }
  };

  return (
    <Screen bleed bottom={bottom + 28}>
      <View style={{ backgroundColor: color.surface2, paddingTop: top + 20, paddingHorizontal: 20, paddingBottom: 48 }}>
        <T as="name">Go Delivery riders</T>
        <T as="hero" style={{ marginTop: 14, marginBottom: 18 }}>Ready to ride?</T>
        {['You see your pay before you take a delivery', 'One delivery at a time, with the way there', 'Cash you collect is shown apart from your pay'].map((line) => (
          <View key={line} style={[styles.row, { gap: 10, alignItems: 'flex-start', marginTop: 8 }]}><Check size={20} color={tone.good.fg} strokeWidth={2.6} /><T style={{ flex: 1 }}>{line}</T></View>
        ))}
      </View>
      <View style={styles.sheet}>
        <Field label="Email" icon={Mail} value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoComplete="email" autoCorrect={false} />
        <Field label="Password" icon={Lock} value={password} onChangeText={setPassword} secret autoCapitalize="none" autoComplete="current-password" onSubmitEditing={submit} />
        {error ? <T as="strong" accessibilityLiveRegion="assertive" style={{ color: tone.bad.fg, marginBottom: 14 }}>{error}</T> : null}
        <Button title="Sign in" height={64} busy={busy} onPress={submit} />
        <Button title="Become a rider" kind="soft" height={56} onPress={() => router.push('/SignUp')} style={{ marginTop: 12 }} />
      </View>
    </Screen>
  );
}
