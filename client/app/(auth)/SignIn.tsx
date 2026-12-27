import { useState } from 'react';
import { Image, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Lock, Mail } from '@shared/icons';
import { errorText } from '@shared/api';
import { color, tone } from '@shared/theme';
import { Button, Field, Screen, Sun, T, styles } from '@shared/ui';
import { MOMENTS } from '../../lib/day';
import { useSession } from '../../lib/session';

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
      <View style={{ height: 420 + top, backgroundColor: color.morning, overflow: 'hidden' }}>
        <Sun size={250} style={{ position: 'absolute', left: 110, top: top + 170 }} />
        <Image source={MOMENTS[1].plate} accessibilityLabel={MOMENTS[1].alt} resizeMode="contain" style={{ position: 'absolute', width: 300, height: 300, left: -90, top: top + 190 }} />
        <Image source={MOMENTS[3].plate} accessibilityLabel={MOMENTS[3].alt} resizeMode="contain" style={{ position: 'absolute', width: 210, height: 210, right: -26, top: top + 220 }} />
        <View style={{ paddingTop: top + 20, paddingHorizontal: 20 }}><T as="name">Go Delivery</T><T as="hero" style={{ marginTop: 14 }}>What time do you eat?</T></View>
      </View>
      <View style={[styles.sheet, { backgroundColor: color.ground }]}>
        <Field label="Email" icon={Mail} value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoComplete="email" autoCorrect={false} />
        <Field label="Password" icon={Lock} value={password} onChangeText={setPassword} secret autoCapitalize="none" autoComplete="current-password" onSubmitEditing={submit} />
        {error ? <T as="strong" accessibilityLiveRegion="assertive" style={{ color: tone.bad.fg, marginBottom: 14 }}>{error}</T> : null}
        <Button title="Sign in" height={62} busy={busy} onPress={submit} />
        <Button title="Create an account" kind="soft" height={54} onPress={() => router.push('/SignUp')} style={{ marginTop: 12 }} />
      </View>
    </Screen>
  );
}
