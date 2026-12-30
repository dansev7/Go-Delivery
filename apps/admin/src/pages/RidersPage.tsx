import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Pencil, Phone } from 'lucide-react';
import { Avatar, Button, Card, Choice, Confirm, Dialog, Empty, Field, Head, IconButton, Tag, Waiting } from '@shared/ui';
import { useLive } from '@shared/useLive';
import { useLoad } from '@shared/useLoad';
import { plural } from '../../../../packages/mobile/format';
import { timeText } from '../../../../packages/mobile/time';
import { deleteRider, getRiders, saveRider, type Rider } from '../lib/data';
import { useSave } from '../lib/useSave';

const VEHICLES = [['motorcycle', 'Motorcycle'], ['scooter', 'Scooter'], ['bicycle', 'Bicycle'], ['car', 'Car']] as const;
type Doing = 'delivering' | 'free' | 'off';
const doing = (r: Rider): Doing => (r.delivering ? 'delivering' : r.status === 'offline' ? 'off' : 'free');
const TAGS = { delivering: ['info', 'Delivering'], free: ['good', 'Free'], off: ['quiet', 'Off duty'] } as const;

function Edit({ rider: r, onClose, onSaved }: { rider: Rider; onClose: () => void; onSaved: () => unknown }) {
  const { busy, save } = useSave();
  const [deleting, setDeleting] = useState(false);
  const run = async (work: () => Promise<unknown>, done: string) => { if (await save(work, done)) { await onSaved(); onClose(); } };
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    void run(() => saveRider(r.rider_id, { vehicle_type: String(form.get('vehicle')), location: String(form.get('location')), status: r.status }), `${r.rider_name} is saved`);
  };
  if (deleting) return <Confirm title={`Delete ${r.rider_name}?`} text="They can no longer sign in. Orders they delivered stay." action="Delete rider" onClose={() => setDeleting(false)} onYes={() => run(() => deleteRider(r.rider_id), `${r.rider_name} is deleted`)} />;
  return (
    <Dialog title={r.rider_name} onClose={onClose}>
      <form className="stack" style={{ gap: 15 }} onSubmit={submit}>
        <p><small>Signs in with</small><br />{r.rider_email}</p>
        <Field label="Vehicle"><select name="vehicle" required defaultValue={r.vehicle_type ?? ''}><option value="" disabled>Choose one</option>{VEHICLES.map(([value, title]) => <option key={value} value={value}>{title}</option>)}</select></Field>
        <Field label="Usual area" hint="At least 5 letters"><input name="location" required minLength={5} defaultValue={r.location ?? ''} placeholder="Bole, Addis Ababa" /></Field>
        <div className="actions"><Button type="submit" busy={busy}>Save</Button><Button kind="danger" disabled={busy || Boolean(r.delivering)} title={r.delivering ? 'Finish the delivery first' : undefined} onClick={() => setDeleting(true)}>Delete rider</Button></div>
      </form>
    </Dialog>
  );
}

export default function RidersPage() {
  const { data: riders, error, reload } = useLoad(getRiders, '', 15000);
  useLive(() => void reload());
  const [show, setShow] = useState<Doing | 'all'>('all');
  const [editing, setEditing] = useState<Rider>();
  const count = (d: Doing) => riders?.filter((r) => doing(r) === d).length ?? 0;
  const shown = riders?.filter((r) => show === 'all' || doing(r) === show) ?? [];
  return (
    <>
      <Head title="Riders" text={riders && plural(riders.length, 'rider')}><Link className="button" to="/people?add=rider">Add a rider</Link></Head>
      {!riders ? <Waiting error={error} retry={reload} /> : (
        <div className="stack">
          <div><Choice label="Show" value={show} onChange={setShow} options={[['all', `All ${riders.length}`], ['delivering', `Delivering ${count('delivering')}`], ['free', `Free ${count('free')}`], ['off', `Off duty ${count('off')}`]]} /></div>
          <Card>
            {shown.length === 0 && <Empty title="No riders here" />}
            <ul className="list">
              {shown.map((r) => {
                const [tone, title] = TAGS[doing(r)];
                return (
                  <li key={r.rider_id} className="row" style={{ flexWrap: 'wrap' }}>
                    <Avatar name={r.rider_name} image={r.rider_picture} size={46} />
                    <div className="grow" style={{ minWidth: 190 }}><b>{r.rider_name}</b><br /><small>{[VEHICLES.find(([v]) => v === r.vehicle_type)?.[1] ?? 'Vehicle not set', r.location, `${r.delivered} delivered in 30 days`].filter(Boolean).join(', ')}</small>{r.delivering?.map((d) => <p key={d.order_id} className="small">Order {d.order_id}{d.order_status === 'on_the_way' ? '' : ', not picked up yet'}, to {d.address}{d.promised_at && `, due ${timeText(d.promised_at)}`}</p>)}</div>
                    <Tag tone={tone}>{title}</Tag>
                    {r.rider_phone && <a className="icon" href={`tel:${r.rider_phone}`} aria-label={`Call ${r.rider_name}`} title={r.rider_phone}><Phone size={20} aria-hidden /></a>}
                    <IconButton label={`Edit ${r.rider_name}`} icon={Pencil} onClick={() => setEditing(r)} />
                  </li>
                );
              })}
            </ul>
          </Card>
        </div>
      )}
      {editing && <Edit rider={editing} onClose={() => setEditing(undefined)} onSaved={reload} />}
    </>
  );
}
