import { useState, type FormEvent } from 'react';
import { LocateFixed } from 'lucide-react';
import { errorText } from '@shared/api';
import { Button, Choice, Dialog, Field, useToast } from '@shared/ui';
import { saveAddress, type Address } from '../lib/data';

const LABELS = ['Home', 'Work', 'Other'] as const;
export function AddressDialog({ address, onClose, onSaved }: { address?: Address; onClose: () => void; onSaved: (a: Address) => unknown }) {
  const toast = useToast();
  const [label, setLabel] = useState(address?.label ?? 'Home');
  const [spot, setSpot] = useState(address?.latitude != null && address.longitude != null ? { latitude: address.latitude, longitude: address.longitude } : null);
  const [busy, setBusy] = useState('');
  const locate = () => {
    setBusy('locate');
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => { setSpot({ latitude: coords.latitude, longitude: coords.longitude }); setBusy(''); },
      () => { toast('We could not find you. Describing the place in words is fine too.', true); setBusy(''); },
      { enableHighAccuracy: true, timeout: 15000 },
    );
  };
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const f = new FormData(event.currentTarget);
    setBusy('save');
    try {
      const saved = await saveAddress({ address_id: address?.address_id, label, address: String(f.get('address')).trim(), note: String(f.get('note')).trim() || null, latitude: spot?.latitude ?? null, longitude: spot?.longitude ?? null });
      await onSaved(saved);
      onClose();
    } catch (e) { toast(errorText(e), true); setBusy(''); }
  };
  return (
    <Dialog title={address ? 'Change address' : 'Where do you want your food?'} onClose={onClose}>
      <form className="stack" style={{ gap: 16 }} onSubmit={submit}>
        <div><Choice<string> label="Kind of address" value={LABELS.includes(label as 'Home') ? label : 'Other'} onChange={setLabel} options={LABELS.map((l) => [l, l])} /></div>
        <Field label="Address"><textarea name="address" required rows={2} maxLength={500} defaultValue={address?.address} placeholder="Area, street, building, floor" /></Field>
        <Field label="Note for the rider"><input name="note" maxLength={300} defaultValue={address?.note ?? ''} placeholder="Blue gate, call when you are there" /></Field>
        <div className="row" style={{ flexWrap: 'wrap' }}><p className="grow small">{spot ? 'The rider sees the exact spot.' : 'Are you at this address now? Then the rider can see the exact spot.'}</p>{spot ? <Button kind="line" onClick={() => setSpot(null)}>Remove the spot</Button> : <Button kind="soft" icon={LocateFixed} busy={busy === 'locate'} onClick={locate}>I am there now</Button>}</div>
        <div><Button type="submit" big busy={busy === 'save'}>Save address</Button></div>
      </form>
    </Dialog>
  );
}
