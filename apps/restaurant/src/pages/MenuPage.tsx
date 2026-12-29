import { useState, type FormEvent } from 'react';
import { Plus } from 'lucide-react';
import { errorText } from '@shared/api';
import { Button, Card, Confirm, Dialog, Empty, Field, Head, Photo, PhotoButton, SearchBox, Switch, useToast, Waiting } from '@shared/ui';
import { useLoad } from '@shared/useLoad';
import { birr } from '../../../../packages/mobile/format';
import { deleteDish, getMenu, saveDish, type Dish } from '../lib/data';
import { useRestaurant } from '../lib/kitchen';
import { OptionsEditor } from './OptionsEditor';

const isOn = (dish: Dish) => dish.availability_status !== false;

function DishForm({ dish, sections, onSaved, onClose }: { dish: Partial<Dish>; sections: string[]; onSaved: () => unknown; onClose: () => void }) {
  const { restaurant_id } = useRestaurant();
  const toast = useToast();
  const [form, setForm] = useState({ name: dish.name ?? '', description: dish.description ?? '', price: dish.price ? String(Number(dish.price)) : '', category: dish.category ?? '', image: dish.image ?? null, options: dish.options ?? [] });
  const [busy, setBusy] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const isNew = !dish.menu_item_id;

  const run = async (work: () => Promise<unknown>, done: string) => {
    setBusy(true);
    try {
      await work();
      await onSaved();
      toast(done);
      onClose();
    } catch (e) {
      toast(errorText(e), true);
      setBusy(false);
    }
  };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    void run(() => saveDish(restaurant_id, { ...form, name: form.name.trim(), category: form.category.trim(), menu_item_id: dish.menu_item_id, availability_status: dish.availability_status ?? true }), isNew ? `${form.name} is on the menu` : `${form.name} is saved`);
  };

  if (deleting) return <Confirm title={`Delete ${dish.name}?`} text="Customers can no longer order it. Past orders keep it. If it is only sold out, switch it off instead." action="Delete dish" onClose={() => setDeleting(false)} onYes={() => run(() => deleteDish(dish.menu_item_id!), `${dish.name} is deleted`)} />;
  return (
    <Dialog title={isNew ? 'Add a dish' : `Edit ${dish.name}`} onClose={onClose}>
      <form className="stack" style={{ gap: 15 }} onSubmit={submit}>
        <div style={{ position: 'relative' }}><Photo image={form.image} alt={form.name} width="100%" height={210} style={{ borderRadius: 14 }} /><span style={{ position: 'absolute', left: 14, bottom: 14 }}><PhotoButton label={form.image ? 'Change photo' : 'Add a photo'} onPick={(image) => setForm((f) => ({ ...f, image }))} /></span></div>
        <Field label="Name"><input required maxLength={100} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
        <Field label="Description"><textarea rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Field>
        <div className="fields" style={{ gridTemplateColumns: '1fr 1fr' }}>
          <Field label="Price in birr"><input required type="number" inputMode="decimal" min="1" max="1000000" step="0.01" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} /></Field>
          <Field label="Section"><input list="sections" maxLength={50} value={form.category} placeholder="Fasting" onChange={(e) => setForm({ ...form, category: e.target.value })} /><datalist id="sections">{sections.map((s) => <option key={s} value={s} />)}</datalist></Field>
        </div>
        <OptionsEditor options={form.options} onChange={(options) => setForm((f) => ({ ...f, options }))} />
        <div className="actions"><Button type="submit" busy={busy}>{isNew ? 'Add to the menu' : 'Save dish'}</Button>{!isNew && <Button kind="danger" disabled={busy} onClick={() => setDeleting(true)}>Delete</Button>}</div>
      </form>
    </Dialog>
  );
}

export default function MenuPage() {
  const { restaurant_id } = useRestaurant();
  const { data: menu, error, reload } = useLoad(() => getMenu(restaurant_id));
  const toast = useToast();
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<Partial<Dish>>();
  const [busy, setBusy] = useState<number>();

  const turn = async (dish: Dish, on: boolean) => {
    setBusy(dish.menu_item_id);
    try {
      await saveDish(restaurant_id, { ...dish, availability_status: on });
      toast(on ? `${dish.name} can be ordered again` : `${dish.name} is sold out`);
    } catch (e) {
      toast(errorText(e), true);
    }
    await reload();
    setBusy(undefined);
  };

  const sections = new Map<string, Dish[]>();
  for (const dish of menu ?? []) {
    if (!`${dish.name} ${dish.category}`.toLowerCase().includes(search.trim().toLowerCase())) continue;
    const section = dish.category?.trim() || 'Other';
    sections.set(section, [...(sections.get(section) ?? []), dish]);
  }
  const off = menu?.filter((d) => !isOn(d)).length ?? 0;
  const bare = menu?.filter((d) => !d.image).length ?? 0;
  const summary = menu?.length ? [`${menu.length - off} on the menu`, off && `${off} sold out`, bare && `${bare} without a photo`].filter(Boolean).join(', ') : undefined;

  return (
    <>
      <Head title="Menu" text={summary}><SearchBox label="Find a dish" value={search} onChange={setSearch} /><Button icon={Plus} onClick={() => setEditing({})}>Add a dish</Button></Head>
      {!menu ? <Waiting error={error} retry={reload} /> : (
        <Card>
          {menu.length === 0 && <Empty title="Your menu is empty" text="Add your first dish. Customers can order it straight away."><Button icon={Plus} onClick={() => setEditing({})}>Add a dish</Button></Empty>}
          {menu.length > 0 && sections.size === 0 && <Empty title="No dish with that name" />}
          <div className="stack">
            {[...sections].map(([section, dishes]) => (
              <section key={section}>
                <h2 style={{ marginBottom: 8 }}>{section}</h2>
                {dishes.map((dish) => (
                  <div key={dish.menu_item_id} className="dish">
                    <button type="button" onClick={() => setEditing(dish)} aria-label={`Edit ${dish.name}`}><Photo image={dish.image} width={60} height={50} /><span style={{ color: isOn(dish) ? undefined : 'var(--muted)', minWidth: 0 }}>{dish.name}</span></button>
                    <b className="num">{birr(dish.price)}</b><small className="sold" title="In the last 30 days">{dish.sold} sold</small>
                    <Switch label={`${dish.name} can be ordered`} on={isOn(dish)} words={['On', 'Sold out']} disabled={busy === dish.menu_item_id} onChange={(on) => turn(dish, on)} />
                  </div>
                ))}
              </section>
            ))}
          </div>
        </Card>
      )}
      {editing && <DishForm dish={editing} sections={[...new Set(menu?.map((d) => d.category?.trim()).filter((c): c is string => Boolean(c)))]} onSaved={reload} onClose={() => setEditing(undefined)} />}
    </>
  );
}
