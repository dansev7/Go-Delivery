import { useState } from 'react';
import { Bike, Mail, Phone, Store } from 'lucide-react';
import { whenText } from '@shared/orders';
import { Button, Card, Choice, Dialog, Empty, Field, Head, Tag, Waiting } from '@shared/ui';
import { useLoad } from '@shared/useLoad';
import { approveApplication, declineApplication, getApplications, type Application } from '../lib/data';
import { useSave } from '../lib/useSave';

const CHECKS = {
  restaurant: ['You called and reached them', 'The business licence is valid', 'The place exists and cooks this food'],
  rider: ['You called and reached them', 'The ID and driving licence are valid', 'They have a phone with internet'],
};

function Decide({ application: a, onClose, onDone }: { application: Application; onClose: () => void; onDone: () => unknown }) {
  const { busy, save } = useSave();
  const [checked, setChecked] = useState<string[]>([]);
  const [note, setNote] = useState('');
  const [account, setAccount] = useState<{ email: string; password: string }>();
  const list = CHECKS[a.kind];
  if (account) {
    return (
      <Dialog title={`${a.name} can start`} onClose={onClose} stay>
        <p>Tell them this by phone. The password is shown only now and stored nowhere. They should change it after signing in.</p>
        <div className="fields"><div><small>Email</small><br /><b style={{ overflowWrap: 'anywhere' }}>{account.email}</b></div><div><small>First password</small><br /><b style={{ fontSize: 22 }}>{account.password}</b></div></div>
        <div className="actions"><Button onClick={onClose}>I passed it on</Button></div>
      </Dialog>
    );
  }
  return (
    <Dialog title={a.business ?? a.name} onClose={onClose}>
      <p>{[a.business && a.name, a.location, a.vehicle && `rides a ${a.vehicle}`].filter(Boolean).join(', ')}</p>
      {a.message && <p>“{a.message}”</p>}
      <div className="actions"><a className="button soft" href={`tel:${a.phone_number}`}><Phone size={18} aria-hidden />{a.phone_number}</a><a className="button line" href={`mailto:${a.email}`}><Mail size={18} aria-hidden />Email</a></div>
      {a.has_account && <p className="problem">There is already an account with this email. Ask for another one.</p>}
      <fieldset style={{ border: 0, padding: 0, margin: 0, display: 'grid', gap: 4 }}>
        <legend className="label">Check before you approve</legend>
        {list.map((c) => <label key={c} className="check"><input type="checkbox" checked={checked.includes(c)} onChange={(e) => setChecked(e.target.checked ? [...checked, c] : checked.filter((x) => x !== c))} />{c}</label>)}
      </fieldset>
      <Field label="Note for the office" hint="Such as the number of the licence. The applicant does not see it."><input maxLength={400} value={note} onChange={(e) => setNote(e.target.value)} /></Field>
      <div className="actions">
        <Button busy={busy} disabled={checked.length < list.length || a.has_account} onClick={async () => { let made; if (await save(async () => { made = await approveApplication(a.application_id, [`Checked: ${checked.join('; ')}`, note].filter(Boolean).join('. ')); }, 'The account is ready')) { setAccount(made); await onDone(); } }}>Approve and make the account</Button>
        <Button kind="danger" disabled={busy} onClick={async () => { if (await save(() => declineApplication(a.application_id, note), 'Declined')) { await onDone(); onClose(); } }}>Decline</Button>
      </div>
    </Dialog>
  );
}

export default function ApplicationsPage() {
  const [show, setShow] = useState<Application['status']>('new');
  const [opened, setOpened] = useState<Application>();
  const { data, error, reload } = useLoad(() => getApplications(show), show, 60000);
  return (
    <>
      <Head title="Applications" text="Restaurants and riders who want to join"><Choice label="Show" value={show} onChange={setShow} options={[['new', 'New'], ['approved', 'Approved'], ['declined', 'Declined']]} /></Head>
      {!data ? <Waiting error={error} retry={reload} /> : (
        <Card>
          {data.length === 0 && <Empty title={show === 'new' ? 'No new applications' : 'None yet'} text={show === 'new' ? 'They come from the page "Work with us" of the website.' : undefined} />}
          <ul className="list">
            {data.map((a) => (
              <li key={a.application_id} className="row" style={{ flexWrap: 'wrap' }}>
                <div className="grow" style={{ minWidth: 220 }}><b>{a.business ?? a.name}</b><br /><small>{[a.business && a.name, a.location, a.vehicle, whenText(a.created_at)].filter(Boolean).join(', ')}</small>{a.note && <><br /><small>{a.note}</small></>}</div>
                <Tag tone={a.kind === 'rider' ? 'info' : 'cook'} icon={a.kind === 'rider' ? Bike : Store}>{a.kind === 'rider' ? 'Rider' : 'Restaurant'}</Tag>
                {a.status === 'new' && <Button kind="soft" onClick={() => setOpened(a)}>Check</Button>}
              </li>
            ))}
          </ul>
        </Card>
      )}
      {opened && <Decide application={opened} onClose={() => setOpened(undefined)} onDone={reload} />}
    </>
  );
}
