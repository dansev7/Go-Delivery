import { useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { errorText } from '@shared/api';
import { Skyline } from '@shared/art';
import { Lock, Mail } from '@shared/icons';
import { useSession } from '@shared/session';
import { color, tone } from '@shared/theme';
import { Button, Field, Screen, Sun, T, styles } from '@shared/ui';

export default function SignIn() {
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
      <StatusBar style="light" />
      <View style={{ height: 390 + top, backgroundColor: color.ink, overflow: 'hidden', justifyContent: 'flex-end' }}>
        <Sun size={230} style={{ position: 'absolute', alignSelf: 'center', top: top + 176 }} />
        <Skyline height={150} />
        <View style={{ position: 'absolute', left: 20, right: 20, top: top + 20 }}><T as="name" style={{ color: color.card }}>Go Delivery riders</T><T as="hero" style={{ color: color.card, marginTop: 14 }}>Ready to ride?</T></View>
      </View>
      <View style={styles.sheet}>
        <Field label="Email" icon={Mail} value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoComplete="email" autoCorrect={false} />
        <Field label="Password" icon={Lock} value={password} onChangeText={setPassword} secret autoCapitalize="none" autoComplete="current-password" onSubmitEditing={submit} />
        {error ? <T as="strong" accessibilityLiveRegion="assertive" style={{ color: tone.bad.fg, marginBottom: 14 }}>{error}</T> : null}
        <Button title="Sign in" height={62} busy={busy} onPress={submit} />
        <Button title="Become a rider" kind="soft" height={54} onPress={() => router.push('/SignUp')} style={{ marginTop: 12 }} />
      </View>
    </Screen>
  );
}
