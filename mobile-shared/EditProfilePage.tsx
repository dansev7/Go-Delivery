import { useEffect, useState } from 'react';
import { Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { MapPin, Phone, UserRound } from './icons';
import { errorText } from './api';
import { BackButton, Button, Field, Loading, Notice, Screen, T } from './ui';
import type { Account, User } from './account';
import { useSession } from './session';

/** `addressLabel` asks for an address too; without it the app keeps addresses elsewhere */
export function EditProfilePage({ account, addressLabel, addressHint }: { account: Account; addressLabel?: string; addressHint?: string }) {
  const router = useRouter();
  const { reloadUser } = useSession();
  const [form, setForm] = useState<User>();
  const [failed, setFailed] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const load = () => { setFailed(''); account.getProfile().then(setForm).catch((e) => setFailed(errorText(e, 'Please try again.'))); };
  useEffect(load, [account]);

  const save = async () => {
    if (!form) return;
    if (form.name.trim().length < 2) return setError('Enter your full name');
    setBusy(true);
    try {
      await account.saveProfile(form);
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
          {addressLabel && <Field label={addressLabel} icon={MapPin} value={form.address ?? ''} onChangeText={(address) => setForm({ ...form, address })} placeholder={addressHint} multiline />}
          <Button title="Save" height={60} busy={busy} onPress={save} />
        </>
      )}
    </Screen>
  );
}
