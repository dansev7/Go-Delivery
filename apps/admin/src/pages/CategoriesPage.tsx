import { useState, type FormEvent } from 'react';
import { Plus } from 'lucide-react';
import { Button, Card, Confirm, Dialog, Empty, Field, Head, Photo, PhotoButton, Waiting } from '@shared/ui';
import { useLoad } from '@shared/useLoad';
import { plural } from '../../../../packages/mobile/format';
import { deleteCategory, getCategories, getRestaurants, saveCategory, type Category } from '../lib/data';
import { useSave } from '../lib/useSave';

function Edit({ category, used, onClose, onSaved }: { category: Partial<Category>; used: number; onClose: () => void; onSaved: () => unknown }) {
  const { busy, save } = useSave();
  const [name, setName] = useState(category.name ?? '');
  const [image, setImage] = useState(category.image ?? null);
  const [deleting, setDeleting] = useState(false);
  const run = async (work: () => Promise<unknown>, done: string) => { if (await save(work, done)) { await onSaved(); onClose(); } };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    void run(() => saveCategory({ category_id: category.category_id, name: name.trim(), ...(image && { image }) }), `${name.trim()} is saved`);
  };
  if (deleting) return <Confirm title={`Delete ${category.name}?`} text="Customers can no longer choose this kind of food." action="Delete category" onClose={() => setDeleting(false)} onYes={() => run(() => deleteCategory(category.category_id!), `${category.name} is deleted`)} />;
  return (
    <Dialog title={category.category_id ? `Edit ${category.name}` : 'Add a category'} onClose={onClose}>
      <form className="stack" style={{ gap: 15 }} onSubmit={submit}>
        <div style={{ position: 'relative' }}><Photo image={image} alt={name} width="100%" height={210} style={{ borderRadius: 14 }} /><span style={{ position: 'absolute', left: 14, bottom: 14 }}><PhotoButton label={image ? 'Change photo' : 'Add a photo'} onPick={setImage} /></span></div>
        <Field label="Name"><input required maxLength={50} value={name} onChange={(e) => setName(e.target.value)} /></Field>
        {used > 0 && <small>{plural(used, 'restaurant uses', 'restaurants use')} this category. To rename or delete it, first move them to another one.</small>}
        <div className="actions"><Button type="submit" busy={busy} disabled={used > 0 && name.trim() !== category.name}>Save</Button>{category.category_id && <Button kind="danger" disabled={busy || used > 0} onClick={() => setDeleting(true)}>Delete</Button>}</div>
      </form>
    </Dialog>
  );
}

export default function CategoriesPage() {
  const { data, error, reload } = useLoad(async () => {
    const [categories, restaurants] = await Promise.all([getCategories(), getRestaurants()]);
    return { categories, used: (name?: string) => restaurants.filter((r) => r.category === name).length };
  });
  const [editing, setEditing] = useState<Partial<Category>>();
  return (
    <>
      <Head title="Categories" text="The kinds of food customers can choose from"><Button icon={Plus} onClick={() => setEditing({})}>Add a category</Button></Head>
      {!data ? <Waiting error={error} retry={reload} /> : data.categories.length === 0 ? <Card><Empty title="No categories yet" /></Card> : (
        <ul style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(210px, 100%), 1fr))', gap: 16 }}>
          {data.categories.map((c) => <li key={c.category_id}><button type="button" className="card" style={{ width: '100%', padding: 12, textAlign: 'left' }} aria-label={`Edit ${c.name}`} onClick={() => setEditing(c)}><Photo image={c.image} width="100%" height={130} /><b style={{ display: 'block', marginTop: 10, fontSize: 18 }}>{c.name}</b><small>{plural(data.used(c.name), 'restaurant')}</small></button></li>)}
        </ul>
      )}
      {editing && data && <Edit category={editing} used={data.used(editing.name)} onClose={() => setEditing(undefined)} onSaved={reload} />}
    </>
  );
}
