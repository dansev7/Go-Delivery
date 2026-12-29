import { useDeferredValue, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Pencil, Plus } from 'lucide-react';
import { useSession } from '@shared/session';
import { Avatar, Button, Card, Choice, Confirm, Dialog, Empty, Field, Head, IconButton, SearchBox, Tag, Waiting } from '@shared/ui';
import { useLoad } from '@shared/useLoad';
import { plural } from '../../../../packages/mobile/format';
import { dayText } from '../../../../packages/mobile/time';
import { createPerson, deletePerson, getPeople, PAGE, savePerson, type Details, type Person, type Role } from '../lib/data';
import { useSave } from '../lib/useSave';

const ROLES: [Role, string][] = [['customer', 'Customer'], ['restaurant_manager', 'Restaurant manager'], ['rider', 'Rider'], ['admin', 'Administrator']];
const roleName = (role: Role) => ROLES.find(([r]) => r === role)?.[1] ?? role;

function Edit({ person, role, onClose, onSaved }: { person?: Person; role: Role; onClose: () => void; onSaved: () => unknown }) {
  const { user } = useSession();
  const { busy, save } = useSave();
  const [deleting, setDeleting] = useState(false);
  const run = async (work: () => Promise<unknown>, done: string) => { if (await save(work, done)) { await onSaved(); onClose(); } };
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const { password, ...details } = Object.fromEntries(new FormData(event.currentTarget)) as unknown as Details;
    const all = { ...details, ...(password && { password }) };
    void run(() => (person ? savePerson(person.user_id, all) : createPerson(all)), person ? `${details.name} is saved` : `${details.name} can sign in now`);
  };
  if (deleting && person) return <Confirm title={`Delete ${person.name}?`} text="They can no longer sign in, and their personal details are erased. Past orders stay, without a name." action="Delete account" onClose={() => setDeleting(false)} onYes={() => run(() => deletePerson(person.user_id), `${person.name} is deleted`)} />;
  return (
    <Dialog title={person ? person.name : 'Add an account'} onClose={onClose}>
      <form className="stack" style={{ gap: 15 }} onSubmit={submit} autoComplete="off">
        {person ? <p><Tag>{roleName(person.role)}</Tag></p> : <Field label="Kind of account"><select name="role" defaultValue={role}>{ROLES.map(([r, title]) => <option key={r} value={r}>{title}</option>)}</select></Field>}
        <Field label="Name"><input name="name" required minLength={2} maxLength={100} defaultValue={person?.name} /></Field>
        <Field label="Email"><input name="email" type="email" required defaultValue={person?.email} /></Field>
        <div className="fields" style={{ gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' }}>
          <Field label="Phone"><input name="phone_number" type="tel" defaultValue={person?.phone_number ?? ''} /></Field>
          <Field label="Address"><input name="address" defaultValue={person?.address ?? ''} /></Field>
        </div>
        <Field label={person ? 'New password' : 'Password'} hint={`${person ? 'Leave empty to keep the current one. ' : ''}At least 8 characters, with a small letter, a capital letter and a number.`}><input name="password" type="password" minLength={8} required={!person} autoComplete="new-password" /></Field>
        <div className="actions"><Button type="submit" busy={busy}>{person ? 'Save' : 'Add account'}</Button>{person && person.user_id !== user.user_id && <Button kind="danger" disabled={busy} onClick={() => setDeleting(true)}>Delete account</Button>}</div>
      </form>
    </Dialog>
  );
}

export default function PeoplePage() {
  const [params, setParams] = useSearchParams();
  const adding = ROLES.find(([r]) => r === params.get('add'))?.[0];
  const [role, setRole] = useState<Role | ''>('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<Person>();
  const query = useDeferredValue(search.trim());
  const { data, error, reload } = useLoad(() => getPeople(role, query, page), `${role} ${page} ${query}`);
  const total = Number(data?.pagination.total_items ?? 0);
  return (
    <>
      <Head title="People" text={data && plural(total, 'account')}><SearchBox label="Name, email or phone" value={search} onChange={(s) => { setSearch(s); setPage(1); }} /><Button icon={Plus} onClick={() => setParams({ add: role || 'customer' })}>Add an account</Button></Head>
      <div className="stack">
        <div><Choice<Role | ''> label="Show" value={role} onChange={(r) => { setRole(r); setPage(1); }} options={[['', 'Everyone'], ['customer', 'Customers'], ['restaurant_manager', 'Managers'], ['rider', 'Riders'], ['admin', 'Administrators']]} /></div>
        {!data ? <Waiting error={error} retry={reload} /> : (
          <Card>
            {data.users.length === 0 && <Empty title="Nobody matches" />}
            <ul className="list">
              {data.users.map((p) => (
                <li key={p.user_id} className="row">
                  <Avatar name={p.name} image={p.profile_picture} size={44} />
                  <div className="grow" style={{ overflowWrap: 'anywhere' }}><b>{p.name}</b><br /><small>{[p.email, p.phone_number].filter(Boolean).join(', ')}</small><br /><small>{roleName(p.role)}, joined: {dayText(p.created_at)}{p.role === 'customer' && `, ${plural(p.order_count, 'order')}`}</small></div>
                  <IconButton label={`Edit ${p.name}`} icon={Pencil} onClick={() => setEditing(p)} />
                </li>
              ))}
            </ul>
            {total > PAGE && <div className="actions" style={{ justifyContent: 'center', marginTop: 16 }}><Button kind="line" disabled={page === 1} onClick={() => setPage(page - 1)}>Newer</Button><span>{page} of {Math.ceil(total / PAGE)}</span><Button kind="line" disabled={page * PAGE >= total} onClick={() => setPage(page + 1)}>Older</Button></div>}
          </Card>
        )}
      </div>
      {editing && <Edit person={editing} role={editing.role} onClose={() => setEditing(undefined)} onSaved={reload} />}
      {adding && <Edit role={adding} onClose={() => setParams({}, { replace: true })} onSaved={reload} />}
    </>
  );
}
