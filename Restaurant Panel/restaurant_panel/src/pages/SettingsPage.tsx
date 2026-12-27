import { useState, type FormEvent } from 'react';
import { LocateFixed, Minus, Plus } from 'lucide-react';
import { errorText } from '@shared/api';
import { ProfileCards } from '@shared/profile';
import { useSession } from '@shared/session';
import { Button, Card, Field, Head, Photo, PhotoButton, SunDisc, useToast } from '@shared/ui';
import { useLoad } from '@shared/useLoad';
import { clockText, minutesOfDay, openingHours, partOfDay } from '../../../../mobile-shared/time';
import { getCategories, saveRestaurant } from '../lib/data';
import { useKitchen } from '../lib/kitchen';

const clock = (minutes: number) => `${String(Math.floor(minutes / 60) % 24).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
/** Reads "9.0108, 38.7613", which is what Google Maps copies */
const readPosition = (text: string) => {
  const m = /^\s*(-?\d{1,2}(?:\.\d+)?)\s*[, ]\s*(-?\d{1,3}(?:\.\d+)?)\s*$/.exec(text);
  return m && Math.abs(Number(m[1])) <= 90 && Math.abs(Number(m[2])) <= 180 ? { latitude: Number(m[1]), longitude: Number(m[2]) } : null;
};

function RestaurantForm() {
  const { restaurant, reload } = useKitchen();
  const { user } = useSession();
  const toast = useToast();
  const { data: categories } = useLoad(getCategories);
  const hours = openingHours(restaurant?.opening_hours);
  const [form, setForm] = useState({
    name: restaurant?.name ?? '', category: restaurant?.category ?? '', phone_number: restaurant?.phone_number ?? '', location: restaurant?.location ?? '',
    image: restaurant?.image ?? null, logo: restaurant?.logo ?? null, from: hours ? clock(hours.from) : '', to: hours ? clock(hours.to) : '',
    minutes: restaurant?.average_delivery_time ?? 35, position: restaurant?.latitude != null ? `${restaurant.latitude}, ${restaurant.longitude}` : '',
  });
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState(false);
  const [now] = useState(() => minutesOfDay(new Date()));
  const set = (change: Partial<typeof form>) => setForm((f) => ({ ...f, ...change }));
  const promised = now + form.minutes;

  const here = () => navigator.geolocation.getCurrentPosition(
    ({ coords }) => set({ position: `${coords.latitude.toFixed(5)}, ${coords.longitude.toFixed(5)}` }),
    () => toast('Your browser did not share where you are. Paste the position from Google Maps instead.', true),
  );
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const position = readPosition(form.position);
    if (form.position.trim() && !position) return setProblem('The map position should look like 9.0108, 38.7613');
    if (Boolean(form.from) !== Boolean(form.to)) return setProblem('Fill in both when you open and when you close');
    setProblem('');
    setBusy(true);
    try {
      await saveRestaurant(user.user_id, {
        name: form.name.trim(), category: form.category, phone_number: form.phone_number, location: form.location, image: form.image, logo: form.logo,
        average_delivery_time: form.minutes, latitude: position?.latitude ?? null, longitude: position?.longitude ?? null,
        ...(form.from && { opening_hours: `Mon-Sun ${form.from}-${form.to}` }),
      }, !restaurant);
      await reload();
      toast(restaurant ? 'Your restaurant is saved' : 'Your restaurant is open for customers. Now add your menu.');
    } catch (e) {
      toast(errorText(e), true);
    }
    setBusy(false);
  };

  return (
    <form className="grid" onSubmit={submit} style={{ gridColumn: 'span 12' }}>
      <section className="card promise c4">
        <h2>An order placed now is promised by</h2>
        <SunDisc size={200} time={clockText(promised)} label={partOfDay(promised)} />
        <label className="label" htmlFor="minutes" style={{ display: 'block', marginBottom: 10 }}>Usual minutes from paid to delivered</label>
        <div className="minutes">
          <button type="button" aria-label="5 minutes less" onClick={() => set({ minutes: Math.max(5, form.minutes - 5) })}><Minus size={22} /></button>
          <input id="minutes" type="number" required min={5} max={180} value={form.minutes || ''} onChange={(e) => set({ minutes: Number(e.target.value) })} />
          <button type="button" aria-label="5 minutes more" onClick={() => set({ minutes: Math.min(180, form.minutes + 5) })}><Plus size={22} /></button>
        </div>
      </section>
      <Card title="What customers see" className="c8">
        <div className="stack" style={{ gap: 16 }}>
          <div className="fields">
            <Field label="Name"><input required maxLength={100} value={form.name} onChange={(e) => set({ name: e.target.value })} /></Field>
            <Field label="Kind of food"><select required value={form.category} onChange={(e) => set({ category: e.target.value })}><option value="" disabled>Choose one</option>{form.category && !categories?.some((c) => c.name === form.category) && <option>{form.category}</option>}{categories?.map((c) => <option key={c.category_id}>{c.name}</option>)}</select></Field>
            <Field label="Phone"><input type="tel" required value={form.phone_number} onChange={(e) => set({ phone_number: e.target.value })} /></Field>
            <div className="fields" style={{ gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' }}><Field label="Opens"><input type="time" value={form.from} onChange={(e) => set({ from: e.target.value })} /></Field><Field label="Closes"><input type="time" value={form.to} onChange={(e) => set({ to: e.target.value })} /></Field></div>
          </div>
          <Field label="Address"><input required value={form.location} placeholder="Street, and what is next to it" onChange={(e) => set({ location: e.target.value })} /></Field>
          <div className="row" style={{ alignItems: 'end', flexWrap: 'wrap' }}>
            <div className="grow" style={{ minWidth: 230 }}><Field label="Position on the riders' map"><input value={form.position} placeholder="9.0108, 38.7613" aria-invalid={Boolean(form.position.trim()) && !readPosition(form.position)} onChange={(e) => set({ position: e.target.value })} /></Field></div>
            <Button kind="soft" icon={LocateFixed} style={{ minHeight: 48 }} onClick={here}>I am there now</Button>
          </div>
          <small>In Google Maps, right-click your restaurant and click the two numbers to copy them.</small>
          <div className="row" style={{ alignItems: 'stretch', flexWrap: 'wrap' }}>
            <div className="grow" style={{ position: 'relative', minWidth: 230 }}><p className="label" style={{ marginBottom: 6 }}>Cover photo</p><Photo image={form.image} alt="Cover" width="100%" height={200} style={{ borderRadius: 12 }} /><span style={{ position: 'absolute', left: 14, bottom: 14 }}><PhotoButton label={form.image ? 'Change photo' : 'Add a photo'} onPick={(image) => set({ image })} /></span></div>
            <div style={{ position: 'relative', width: 200 }}><p className="label" style={{ marginBottom: 6 }}>Logo</p><Photo image={form.logo} alt="Logo" width={200} height={200} style={{ borderRadius: 12 }} /><span style={{ position: 'absolute', left: 14, bottom: 14 }}><PhotoButton label={form.logo ? 'Change logo' : 'Add a logo'} onPick={(logo) => set({ logo })} /></span></div>
          </div>
          {problem && <p role="alert" className="problem">{problem}</p>}
          <div><Button type="submit" busy={busy}>{restaurant ? 'Save changes' : 'Open my restaurant'}</Button></div>
        </div>
      </Card>
    </form>
  );
}

export default function SettingsPage() {
  const { restaurant } = useKitchen();
  return (
    <>
      <Head title={restaurant ? 'Settings' : 'Welcome'} text={restaurant ? restaurant.name : 'Tell customers about your restaurant to get started.'} />
      <div className="grid"><RestaurantForm key={restaurant?.restaurant_id ?? 'new'} /><ProfileCards className="c6" /></div>
    </>
  );
}
