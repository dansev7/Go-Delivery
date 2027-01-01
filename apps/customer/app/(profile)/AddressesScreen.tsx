import { useState } from 'react';
import { Alert, Linking, Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import * as Location from 'expo-location';
import { Check, LocateFixed, MapPin, Pencil, Plus, Trash2 } from '@shared/icons';
import { errorText } from '@shared/api';
import { useTheme } from '@shared/theme';
import { BackButton, Button, Card, Choice, Field, IconButton, Notice, Screen, T, Tag, Tile, useStyles } from '@shared/ui';
import { deleteAddress, saveAddress, type Address } from '../../lib/api';
import { usePlaces } from '../../lib/places';

type Form = Omit<Address, 'address_id' | 'note'> & { address_id?: number; note: string };
const EMPTY: Form = { label: 'Home', address: '', note: '', latitude: null, longitude: null };
const LABELS = ['Home', 'Work', 'Other'];

/** All addresses. Pressing one makes it the place for the next order. */
export default function AddressesScreen() {
  const { color } = useTheme();
  const styles = useStyles();
  const router = useRouter();
  const { addresses, address: current, choose, reloadAddresses } = usePlaces();
  const [form, setForm] = useState<Form>();
  const [missing, setMissing] = useState(false);
  const [busy, setBusy] = useState<'save' | 'locate' | 'delete'>();
  const editing = form ?? (addresses.length === 0 ? EMPTY : undefined);
  const set = (change: Partial<Form>) => { setForm({ ...(editing ?? EMPTY), ...change }); setMissing(false); };

  const locate = async () => {
    setBusy('locate');
    try {
      const { granted, canAskAgain } = await Location.requestForegroundPermissionsAsync();
      if (!granted) {
        return Alert.alert('Location is off', 'Allow it for this app, or just type your address.', canAskAgain ? undefined : [{ text: 'Open settings', onPress: () => Linking.openSettings() }, { text: 'Close', style: 'cancel' }]);
      }
      const { coords } = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
      set({ latitude: coords.latitude, longitude: coords.longitude });
    } catch {
      Alert.alert('We could not find you', 'Go near a window or outside and try again, or just type your address.');
    } finally {
      setBusy(undefined);
    }
  };
  const save = async () => {
    if (!editing?.address.trim()) return setMissing(true);
    setBusy('save');
    try {
      const saved = await saveAddress({ ...editing, address: editing.address.trim(), note: editing.note.trim() || null });
      await reloadAddresses();
      choose(saved);
      setForm(undefined);
      if (!editing.address_id && router.canGoBack()) router.back();
    } catch (e) {
      Alert.alert('Not saved', errorText(e, 'Please try again.'));
    } finally {
      setBusy(undefined);
    }
  };
  const remove = (a: Address) => Alert.alert(`Delete ${a.label}?`, a.address, [
    { text: 'Keep it', style: 'cancel' },
    { text: 'Delete', style: 'destructive', onPress: async () => { try { await deleteAddress(a.address_id); await reloadAddresses(); } catch (e) { Alert.alert('Not deleted', errorText(e, 'Please try again.')); } } },
  ]);

  if (editing) {
    return (
      <Screen>
        <BackButton />
        <T as="title" style={{ marginTop: 18, marginBottom: 20 }}>{editing.address_id ? 'Change address' : 'Where do you want your food?'}</T>
        <Choice label="Kind of address" value={LABELS.includes(editing.label) ? editing.label : 'Other'} onChange={(label) => set({ label })} options={LABELS.map((l) => ({ value: l, title: l }))} />
        <Field label="Address" icon={MapPin} value={editing.address} onChangeText={(address) => set({ address })} placeholder="Area, street, building, floor" error={missing ? 'Please enter the address' : undefined} maxLength={500} multiline style={{ marginTop: 16 }} />
        <Field label="Note for the rider" value={editing.note} onChangeText={(note) => set({ note })} placeholder="Blue gate, call when you are there" maxLength={300} />
        <Card style={{ marginBottom: 18 }}>
          <View style={[styles.row, { gap: 13, marginBottom: 12 }]}>
            <Tile icon={LocateFixed} />
            <View style={{ flex: 1 }}><T as="strong">{editing.latitude === null ? 'Show the rider the exact spot' : 'The rider sees the exact spot'}</T><T as="small">Do this when you are at the address</T></View>
          </View>
          <Button title={editing.latitude === null ? 'I am there now' : 'Update the spot'} kind="soft" height={48} busy={busy === 'locate'} onPress={locate} />
          {editing.latitude !== null && <Button title="Remove the spot" kind="danger" height={44} onPress={() => set({ latitude: null, longitude: null })} style={{ marginTop: 6 }} />}
        </Card>
        <Button title="Save address" height={60} busy={busy === 'save'} onPress={save} />
        {addresses.length > 0 && <Button title="Back to my addresses" kind="soft" height={50} onPress={() => setForm(undefined)} style={{ marginTop: 10 }} />}
      </Screen>
    );
  }
  return (
    <Screen>
      <BackButton />
      <T as="title" style={{ marginTop: 18, marginBottom: 20 }}>Bring my food to</T>
      <View style={{ gap: 12 }}>
        {addresses.map((a) => {
          const on = a.address_id === current?.address_id;
          return (
            <Card key={a.address_id} style={[{ padding: 12 }, on && { borderWidth: 2, borderColor: color.strong }]}>
              <Pressable onPress={() => { choose(a); if (router.canGoBack()) router.back(); }} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={`${a.label}, ${a.address}`} style={[styles.row, { gap: 13 }]}>
                <Tile icon={on ? Check : MapPin} bg={on ? color.strong : undefined} fg={on ? color.onStrong : undefined} />
                <View style={{ flex: 1 }}><T as="name">{a.label}</T><T as="small">{a.address}</T>{a.latitude !== null && <View style={{ marginTop: 6 }}><Tag title="Exact spot saved" kind="good" /></View>}</View>
              </Pressable>
              <View style={[styles.row, { justifyContent: 'flex-end', gap: 8, marginTop: 6 }]}>
                <IconButton icon={Pencil} label={`Change ${a.label}`} onPress={() => setForm({ ...a, note: a.note ?? '' })} />
                <IconButton icon={Trash2} label={`Delete ${a.label}`} onPress={() => remove(a)} />
              </View>
            </Card>
          );
        })}
      </View>
      {addresses.length === 0 && <Notice title="No addresses yet" message="Add the first one." />}
      <Button title="Add an address" icon={Plus} kind="plain" height={56} onPress={() => setForm(EMPTY)} style={{ marginTop: 16 }} />
    </Screen>
  );
}
