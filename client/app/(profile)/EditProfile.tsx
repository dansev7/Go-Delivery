import { useEffect, useState } from 'react';
import { Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { MapPin, Phone, UserRound } from '@shared/icons';
import { errorText } from '@shared/api';
import { BackButton, Button, Field, Loading, Notice, Screen, T } from '@shared/ui';
import { getProfile, saveProfile, type User } from '../../lib/api';
import { useSession } from '../../lib/session';

export default function EditProfile() {
  const router = useRouter();
  const { reloadUser } = useSession();
  const [form, setForm] = useState<User>();
  const [failed, setFailed] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const load = () => { setFailed(''); getProfile().then(setForm).catch((e) => setFailed(errorText(e, 'Please try again.'))); };
  useEffect(load, []);

  const save = async () => {
    if (!form) return;
    if (form.name.trim().length < 2) return setError('Enter your full name');
    setBusy(true);
    try {
      await saveProfile(form);
      await reloadUser();
      router.back();
    } catch (e) {
      Alert.alert('Not saved', errorText(e, 'Please try again.'));
      setBusy(false);
    }
  };

  return (
    <Screen>
      <BackButton />
      <T as="title" style={{ marginTop: 18, marginBottom: 20 }}>Your details</T>
      {!form && (failed ? <Notice title="Could not load your details" message={failed} action="Try again" onAction={load} /> : <Loading rows={2} />)}
      {form && (
        <>
          <Field label="Full name" icon={UserRound} value={form.name} onChangeText={(name) => { setForm({ ...form, name }); setError(''); }} error={error} />
          <Field label="Phone" icon={Phone} value={form.phone_number ?? ''} onChangeText={(phone_number) => setForm({ ...form, phone_number })} keyboardType="phone-pad" />
          <Field label="Where we bring your food" icon={MapPin} value={form.address ?? ''} onChangeText={(address) => setForm({ ...form, address })} placeholder="Street, house number, what to look for" multiline />
          <Button title="Save" height={60} busy={busy} onPress={save} />
        </>
      )}
    </Screen>
  );
}
