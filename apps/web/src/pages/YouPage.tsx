import { useState } from 'react';
import { MapPin, Pencil, Plus, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ProfileCards } from '@shared/profile';
import { Button, Card, Change, Confirm, DayBars, Empty, Fact, Head, IconButton, Photo, Tag, useToast, Waiting } from '@shared/ui';
import { errorText } from '@shared/api';
import { useLoad } from '@shared/useLoad';
import { birr, plural } from '../../../../packages/mobile/format';
import { clockText, dayText, partOfDay } from '../../../../packages/mobile/time';
import { deleteAddress, getAddresses, getComplaints, getHabits, type Address } from '../lib/data';
import { AddressDialog } from '../parts/AddressDialog';
import { useTitle } from '../parts/Layout';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const monthName = (m: string) => MONTHS[Number(m.slice(5)) - 1]!;

function Habits() {
  const { data: h, error, reload } = useLoad(getHabits);
  if (!h) return <Waiting error={error} retry={reload} />;
  if (!h.orders) return <Card title="Your habits"><Empty title="Nothing to tell yet" text="After your first orders you see here what you spend and what you like."><Link className="button" to="/food">Find food</Link></Empty></Card>;
  const most = Math.max(...h.kinds.map((k) => k.portions));
  return (
    <div className="grid">
      <Fact label="This month" value={birr(Math.round(Number(h.this_month)))}><Change now={Number(h.this_month)} before={Number(h.last_month)} lessIsBetter /></Fact>
      <Fact label="Orders so far" value={String(h.orders)}><p className="small">{birr(Math.round(Number(h.average)))} on average</p></Fact>
      <Fact label="Saved with codes" value={birr(Math.round(Number(h.saved)))} />
      <Fact label="You usually order" value={h.usual_hour === null ? 'No habit yet' : `${clockText(h.usual_hour * 60)} ${partOfDay(h.usual_hour * 60)}`} />
      <Card title="Spent each month" className="c7"><DayBars label="Spent in each of the last six months" days={h.months.map((m) => ({ key: m.month, name: monthName(m.month).slice(0, 3), value: Number(m.spent), tip: `${monthName(m.month)}: ${birr(m.spent)} in ${plural(m.orders, 'order')}` }))} /></Card>
      <Card title="What you like" className="c5">
        <ul className="list">{h.kinds.map((k) => <li key={k.name}><div className="row"><span className="grow">{k.name}</span><small>{plural(k.portions, 'portion')}</small></div><span className="meter" style={{ marginTop: 6 }}><i style={{ width: `${(k.portions / most) * 100}%` }} /></span></li>)}</ul>
        <ul className="list" style={{ marginTop: 10 }}>{h.restaurants.slice(0, 3).map((r) => <li key={r.restaurant_id}><Link to={`/restaurants/${r.restaurant_id}`} className="row" style={{ color: 'var(--text)', textDecoration: 'none' }}><Photo image={r.image} width={44} height={44} /><span className="grow">{r.name}</span><small>{plural(r.orders, 'order')}</small></Link></li>)}</ul>
      </Card>
    </div>
  );
}

export default function YouPage() {
  useTitle('You');
  const toast = useToast();
  const { data: addresses, reload } = useLoad(getAddresses);
  const { data: complaints } = useLoad(getComplaints);
  const [editing, setEditing] = useState<Address | 'new'>();
  const [removing, setRemoving] = useState<Address>();
  return (
    <div className="wide page">
      <Head title="You" />
      <div className="stack">
        <Habits />
        <div className="grid">
          <Card title="Addresses" className="c6" side={<Button kind="soft" icon={Plus} onClick={() => setEditing('new')}>Add</Button>}>
            {addresses?.length === 0 && <Empty title="No address yet" />}
            <ul className="list">{addresses?.map((a) => <li key={a.address_id} className="row"><MapPin size={21} color="var(--muted)" aria-hidden /><div className="grow"><b>{a.label}</b><br /><small>{a.address}</small></div><IconButton label={`Change ${a.label}`} icon={Pencil} onClick={() => setEditing(a)} /><IconButton label={`Delete ${a.label}`} icon={Trash2} onClick={() => setRemoving(a)} /></li>)}</ul>
          </Card>
          {complaints && complaints.length > 0 && <Card title="What you told us" className="c6"><ul className="list">{complaints.map((c) => <li key={c.complaint_id}><div className="row"><Link className="grow" to={`/orders/${c.order_id}`}>{c.restaurant_name}, {dayText(c.created_at)}</Link><Tag tone={c.status === 'solved' ? 'good' : 'soon'}>{c.status === 'solved' ? 'Answered' : 'We are on it'}</Tag></div><small>“{c.message}”</small>{c.answer && <p style={{ marginTop: 5 }}><b>Our answer:</b> {c.answer}</p>}</li>)}</ul></Card>}
          <ProfileCards className="c6" address={false} />
        </div>
      </div>
      {editing && <AddressDialog address={editing === 'new' ? undefined : editing} onClose={() => setEditing(undefined)} onSaved={reload} />}
      {removing && <Confirm title={`Delete ${removing.label}?`} text={removing.address} action="Delete" onClose={() => setRemoving(undefined)} onYes={async () => { try { await deleteAddress(removing.address_id); await reload(); } catch (e) { toast(errorText(e), true); } setRemoving(undefined); }} />}
    </div>
  );
}
