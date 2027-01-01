import { useState, type FormEvent } from 'react';
import { Phone } from 'lucide-react';
import { whenText } from '@shared/orders';
import { Button, Card, Choice, Dialog, Empty, Field, Head, Tag, Waiting } from '@shared/ui';
import { useLoad } from '@shared/useLoad';
import { birr } from '../../../../packages/mobile/format';
import { getComplaints, COMPLAINT_PAGE, solveComplaint, type Complaint } from '../lib/data';
import { useSave } from '../lib/useSave';

const TOPICS: Record<Complaint['topic'], string> = { late: 'Too late', missing: 'Something missing', quality: 'Food not good', rider: 'The rider', payment: 'Payment', other: 'Something else' };
const isLate = (c: Complaint) => Boolean(c.promised_at && c.delivery_time && c.delivery_time > c.promised_at);

function Solve({ complaint: c, onClose, onDone }: { complaint: Complaint; onClose: () => void; onDone: () => unknown }) {
  const { busy, save } = useSave();
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const answer = String(new FormData(event.currentTarget).get('answer'));
    if (await save(() => solveComplaint(c.complaint_id, answer), `${c.customer_name.split(' ')[0]} gets your answer`)) { await onDone(); onClose(); }
  };
  return (
    <Dialog title={`${TOPICS[c.topic]}, order ${c.order_id}`} onClose={onClose}>
      <p>“{c.message}”</p>
      <p className="small">{[`${birr(c.total_price)} from ${c.restaurant_name}`, c.rider_name && `brought by ${c.rider_name}`, isLate(c) && 'it did arrive late'].filter(Boolean).join(', ')}</p>
      <div className="actions">
        {c.customer_phone && <a className="button soft" href={`tel:${c.customer_phone}`}><Phone size={18} aria-hidden />{c.customer_name}</a>}
        {c.restaurant_phone && <a className="button line" href={`tel:${c.restaurant_phone}`}><Phone size={18} aria-hidden />Restaurant</a>}
      </div>
      <form className="stack" style={{ gap: 14 }} onSubmit={submit}>
        <Field label="Your answer" hint="The customer reads this. Money goes back from the Orders page."><textarea name="answer" required rows={4} maxLength={1000} placeholder="We are sorry. We talked to the restaurant and…" /></Field>
        <div><Button type="submit" busy={busy}>Answer and close</Button></div>
      </form>
    </Dialog>
  );
}

export default function ComplaintsPage() {
  const [show, setShow] = useState<Complaint['status']>('open');
  const [pages, setPages] = useState(1);
  const [opened, setOpened] = useState<Complaint>();
  const { data, error, reload } = useLoad(async () => {
    let list: Complaint[] = [];
    for (let page = 0; page < pages; page++) {
      const next = await getComplaints(show, list.at(-1)?.complaint_id);
      list = [...list, ...next];
      if (next.length < COMPLAINT_PAGE) return { list, more: false };
    }
    return { list, more: true };
  }, `${show} ${pages}`, 60000);
  return (
    <>
      <Head title="Complaints" text="What went wrong for customers"><Choice label="Show" value={show} onChange={(s) => { setShow(s); setPages(1); }} options={[['open', 'Open'], ['solved', 'Solved']]} /></Head>
      {!data ? <Waiting error={error} retry={reload} /> : (
        <Card>
          {data.list.length === 0 && <Empty title={show === 'open' ? 'Nothing to solve' : 'Nothing solved yet'} text={show === 'open' ? 'Customers can write from the page of their order.' : undefined} />}
          <ul className="list">
            {data.list.map((c) => (
              <li key={c.complaint_id} className="row" style={{ alignItems: 'start', flexWrap: 'wrap', padding: '16px 0' }}>
                <div className="grow" style={{ minWidth: 230 }}>
                  <div className="actions" style={{ marginBottom: 6 }}><Tag tone="bad">{TOPICS[c.topic]}</Tag>{isLate(c) && <Tag tone="soon">Arrived late</Tag>}<small>{whenText(c.created_at)}</small></div>
                  <p>“{c.message}”</p>
                  <small>{c.customer_name}, order {c.order_id} from {c.restaurant_name}</small>
                  {c.answer && <p style={{ marginTop: 8 }}><b>Answer:</b> {c.answer}</p>}
                </div>
                {c.status === 'open' && <Button kind="soft" onClick={() => setOpened(c)}>Answer</Button>}
              </li>
            ))}
          </ul>
          {data.more && <div style={{ textAlign: 'center' }}><Button kind="line" onClick={() => setPages(pages + 1)}>Show more</Button></div>}
        </Card>
      )}
      {opened && <Solve complaint={opened} onClose={() => setOpened(undefined)} onDone={reload} />}
    </>
  );
}
