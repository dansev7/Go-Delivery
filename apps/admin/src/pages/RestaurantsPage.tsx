import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { MapPinOff, Pencil } from 'lucide-react';
import { Button, Card, Confirm, Dialog, Empty, Field, Head, IconButton, Photo, PhotoButton, SearchBox, Tag, Waiting } from '@shared/ui';
import { useLoad } from '@shared/useLoad';
import { plural } from '../../../../packages/mobile/format';
import { everyDay, fieldTime, openingHours } from '../../../../packages/mobile/time';
import { closeRestaurant, getCategories, getRestaurants, saveRestaurant, type Category, type Restaurant } from '../lib/data';
import { useSave } from '../lib/useSave';

function Edit({ restaurant: r, categories, onClose, onSaved }: { restaurant: Restaurant; categories: Category[]; onClose: () => void; onSaved: () => unknown }) {
  const { busy, save } = useSave();
  const [closing, setClosing] = useState(false);
  const [image, setImage] = useState(r.image);
  const [logo, setLogo] = useState(r.logo);
  const hours = openingHours(r.opening_hours);
  const run = async (work: () => Promise<unknown>, done: string) => { if (await save(work, done)) { await onSaved(); onClose(); } };
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const { from, to, ...form } = Object.fromEntries(new FormData(event.currentTarget)) as Record<string, string>;
    void run(() => saveRestaurant(r.restaurant_id, { ...form, image, logo, average_delivery_time: Number(form.average_delivery_time), ...(from && to && { opening_hours: everyDay(from, to) }) }), `${form.name} is saved`);
  };
  if (closing) return <Confirm title={`Close ${r.name}?`} text="Customers no longer see it and cannot order there. Its past orders stay." action="Close restaurant" onClose={() => setClosing(false)} onYes={() => run(() => closeRestaurant(r.restaurant_id), `${r.name} is closed`)} />;
  return (
    <Dialog title={r.name} onClose={onClose}>
      <form className="stack" style={{ gap: 15 }} onSubmit={submit}>
        <Field label="Name"><input name="name" required maxLength={100} defaultValue={r.name} /></Field>
        <Field label="Address"><input name="location" required defaultValue={r.location ?? ''} /></Field>
        <div className="fields" style={{ gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' }}>
          <Field label="Phone"><input name="phone_number" type="tel" defaultValue={r.phone_number ?? ''} /></Field>
          <Field label="Kind of food"><select name="category" defaultValue={r.category ?? ''}>{!categories.some((c) => c.name === r.category) && <option>{r.category ?? ''}</option>}{categories.map((c) => <option key={c.category_id}>{c.name}</option>)}</select></Field>
        </div>
        <div className="fields" style={{ gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' }}>
          <Field label="Opens"><input name="from" type="time" defaultValue={hours ? fieldTime(hours.from) : ''} /></Field>
          <Field label="Closes"><input name="to" type="time" defaultValue={hours ? fieldTime(hours.to) : ''} /></Field>
        </div>
        <Field label="Minutes from paid to delivered"><input name="average_delivery_time" type="number" required min={5} max={180} defaultValue={r.average_delivery_time ?? 35} /></Field>
        <div className="row"><Photo image={image} width={84} height={64} /><PhotoButton label="Change photo" onPick={setImage} /></div>
        <div className="row"><Photo image={logo} width={84} height={64} /><PhotoButton label="Change logo" onPick={setLogo} /></div>
        <small>The restaurant sets its place on the riders' map itself.</small>
        <div className="actions"><Button type="submit" busy={busy}>Save</Button><Button kind="danger" disabled={busy} onClick={() => setClosing(true)}>Close restaurant</Button></div>
      </form>
    </Dialog>
  );
}

export default function RestaurantsPage() {
  const { data, error, reload } = useLoad(async () => {
    const [restaurants, categories] = await Promise.all([getRestaurants(), getCategories()]);
    return { restaurants, categories };
  });
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<Restaurant>();
  const shown = data?.restaurants.filter((r) => `${r.name} ${r.location} ${r.category}`.toLowerCase().includes(search.trim().toLowerCase())) ?? [];
  return (
    <>
      <Head title="Restaurants" text={data && plural(data.restaurants.length, 'restaurant')}><SearchBox label="Find a restaurant" value={search} onChange={setSearch} /><Link className="button" to="/people?add=restaurant_manager">Add a restaurant</Link></Head>
      {!data ? <Waiting error={error} retry={reload} /> : (
        <Card>
          {shown.length === 0 && <Empty title={data.restaurants.length ? 'No restaurant matches' : 'No restaurants yet'} text={data.restaurants.length ? undefined : 'Create an account for the manager. They fill in the restaurant when they first sign in.'} />}
          <ul className="list">
            {shown.map((r) => (
              <li key={r.restaurant_id} className="row">
                <Photo image={r.image} width={64} height={52} />
                <div className="grow"><b>{r.name}</b> <small>{r.category}</small><br /><small>{[r.location, r.phone_number].filter(Boolean).join(', ')}</small>{r.latitude === null && <><br /><Tag tone="soon" icon={MapPinOff}>Not on the riders' map</Tag></>}</div>
                <span style={{ textAlign: 'right' }}><b>{r.rating_count ? Number(r.rating).toFixed(1) : 'New'}</b><br /><small>{plural(r.rating_count, 'review')}</small></span>
                <IconButton label={`Edit ${r.name}`} icon={Pencil} onClick={() => setEditing(r)} />
              </li>
            ))}
          </ul>
        </Card>
      )}
      {editing && data && <Edit restaurant={editing} categories={data.categories} onClose={() => setEditing(undefined)} onSaved={reload} />}
    </>
  );
}
