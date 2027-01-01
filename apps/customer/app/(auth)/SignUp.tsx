import { useState } from 'react';
import { useRouter } from 'expo-router';
import { Lock, Mail, Phone, UserRound } from '@shared/icons';
import { errorText } from '@shared/api';
import { useTheme } from '@shared/theme';
import { BackButton, Button, Field, Screen, T } from '@shared/ui';
import { signUp } from '../../lib/api';
import { useSession } from '@shared/session';

export default function SignUp() {
  const { color, tone } = useTheme();
  const router = useRouter();
  const { signIn } = useSession();
  const [form, setForm] = useState({ name: '', email: '', phone_number: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (key: keyof typeof form) => (value: string) => setForm({ ...form, [key]: value });

  const submit = async () => {
    if (form.name.trim().length < 2) return setError('Enter your full name');
    if (!form.phone_number.trim()) return setError('Enter your phone number, so the rider can reach you');
    setBusy(true);
    setError('');
    try {
      await signUp({ ...form, name: form.name.trim(), email: form.email.trim() });
      await signIn(form.email, form.password);
      if (router.canDismiss()) router.dismissAll();
      router.replace('/HomeScreen');
    } catch (e) {
      setError(errorText(e, 'Could not create your account. Please check your details.'));
      setBusy(false);
    }
  };

  return (
    <Screen>
      <BackButton />
      <T as="title" style={{ marginTop: 18, marginBottom: 22 }}>Create your account</T>
      <Field label="Full name" icon={UserRound} value={form.name} onChangeText={set('name')} autoComplete="name" />
      <Field label="Email" icon={Mail} value={form.email} onChangeText={set('email')} keyboardType="email-address" autoCapitalize="none" autoComplete="email" autoCorrect={false} />
      <Field label="Phone" icon={Phone} value={form.phone_number} onChangeText={set('phone_number')} keyboardType="phone-pad" autoComplete="tel" />
      <Field label="Password" icon={Lock} value={form.password} onChangeText={set('password')} secret autoCapitalize="none" autoComplete="new-password" style={{ marginBottom: 6 }} />
      <T as="small" style={{ marginBottom: 16, color: color.muted }}>At least 8 characters, with a capital letter, a small letter and a number.</T>
      {error ? <T as="strong" accessibilityLiveRegion="assertive" style={{ color: tone.bad.fg, marginBottom: 14 }}>{error}</T> : null}
      <Button title="Create account" height={60} busy={busy} onPress={submit} />
    </Screen>
  );
}
