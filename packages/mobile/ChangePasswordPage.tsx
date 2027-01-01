import { useState } from 'react';
import { Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { LockKeyhole } from './icons';
import { errorText } from './api';
import { useTheme } from './theme';
import { BackButton, Button, Field, Screen, T } from './ui';
import type { Account } from './account';

export function ChangePasswordPage({ account }: { account: Account }) {
  const { tone } = useTheme();
  const router = useRouter();
  const [form, setForm] = useState({ old: '', next: '', again: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (key: keyof typeof form) => (value: string) => { setForm({ ...form, [key]: value }); setError(''); };

  const save = async () => {
    if (form.next !== form.again) return setError('The two new passwords are not the same');
    setBusy(true);
    try {
      await account.changePassword((await account.getProfile()).user_id, form.old, form.next);
      Alert.alert('Password changed', 'Your other phones and computers are signed out.');
      router.back();
    } catch (e) {
      setError(errorText(e, 'Could not change your password. Please try again.'));
      setBusy(false);
    }
  };

  return (
    <Screen>
      <BackButton />
      <T as="title" style={{ marginTop: 18, marginBottom: 20 }}>Change password</T>
      <Field label="Current password" icon={LockKeyhole} secret value={form.old} onChangeText={set('old')} autoCapitalize="none" autoComplete="current-password" />
      <Field label="New password" icon={LockKeyhole} secret value={form.next} onChangeText={set('next')} autoCapitalize="none" autoComplete="new-password" />
      <Field label="New password again" icon={LockKeyhole} secret value={form.again} onChangeText={set('again')} autoCapitalize="none" autoComplete="new-password" />
      <T as="small" style={{ marginBottom: 16 }}>At least 8 characters, with a capital letter, a small letter and a number.</T>
      {error ? <T as="strong" accessibilityLiveRegion="assertive" style={{ color: tone.bad.fg, marginBottom: 14 }}>{error}</T> : null}
      <Button title="Change password" height={60} busy={busy} disabled={!form.old || !form.next || !form.again} onPress={save} />
    </Screen>
  );
}
