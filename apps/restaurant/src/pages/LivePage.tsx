import { useEffect, useState } from 'react';
import { Bell, BellOff, Bike, Check, Clock3, CookingPot, PackageCheck, Pause, Play, ReceiptText, Timer, Wallet } from 'lucide-react';
import { errorText } from '@shared/api';
import { Button, Card, Dialog, Empty, Head, TimePlate, Tag, useToast, type Icon } from '@shared/ui';
import { useLoad } from '@shared/useLoad';
import { birr, plural } from '../../../../packages/mobile/format';
import { clockText, isOpenAt, minutesOfDay, openingHours, partOfDay, timeText } from '../../../../packages/mobile/time';
import { getSales, pause, setStatus, type Order } from '../lib/data';
import { setSound, useSound } from '../lib/bell';
import { useKitchen, useRestaurant } from '../lib/kitchen';
import { lengthText, placedAt, span, stateOf } from '@shared/orders';
import { OrderDialog } from './OrderDialog';

const MINUTE = 60000;
const useNow = () => {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const timer = setInterval(() => setNow(Date.now()), 10000); return () => clearInterval(timer); }, []);
  return now;
};

type Job = { order: Order; from: number; to: number; late: boolean; left: string; title: string; tone: string; icon: Icon };

/** Each order is a bar from paid to promised; the sun and its line are now */
const canFinish = (o: Order) => o.order_status === 'confirmed' || o.order_status === 'preparing';
type Handlers = { onOpen: (order: Order) => void; onReady: (order: Order) => void; busy?: number };
function Timeline({ jobs, now, onOpen, onReady, busy }: { jobs: Job[]; now: number } & Handlers) {
  const start = Math.max(now - 60 * MINUTE, Math.min(now - 20 * MINUTE, ...jobs.map((j) => j.from)));
  const last = Math.min(now + 90 * MINUTE, Math.max(now + 25 * MINUTE, ...jobs.map((j) => j.to)));
  const end = last + (last - start) * 0.14; // room for the time after the longest bar
  const x = (time: number) => `${(Math.min(1, Math.max(0, (time - start) / (end - start))) * 100).toFixed(2)}%`;
  const step = (end - start > 80 * MINUTE ? 30 : 15) * MINUTE;
  const marks = [];
  for (let t = Math.ceil(start / step) * step; t < last + MINUTE; t += step) marks.push(t);
  return (
    <div className="scroll wide-only">
      <div className="timeline">
        <div className="top">
          {marks.filter((t) => Math.abs(t - now) > (end - start) * 0.09).map((t) => <span key={t} style={{ left: x(t) }}>{timeText(new Date(t))}</span>)}
          <div style={{ position: 'absolute', left: x(now) }}><TimePlate size={70} time={timeText(new Date(now))} /></div>
        </div>
        <div className="field-of-time" aria-hidden>{marks.map((t) => <i key={t} style={{ left: x(t) }} />)}<i className="now" style={{ left: x(now) }} /></div>
        <ul>
          {jobs.map((j) => (
            <li key={j.order.order_id}>
              <div className="who-what"><button type="button" onClick={() => onOpen(j.order)}><b>{j.order.order_id}</b><small>{j.order.item_summary}</small></button>{canFinish(j.order) && <button type="button" className="button soft" disabled={busy === j.order.order_id} onClick={() => onReady(j.order)}>Ready</button>}</div>
              <div className="track">
                <div className={`bar ${j.late ? 'late' : j.tone}`} style={{ left: x(j.from), width: `calc(${x(Math.max(j.to, now))} - ${x(j.from)})` }}><j.icon size={21} aria-hidden /><span><b>{j.title}</b><small>{j.left}</small></span></div>
                {!j.late && j.to <= last && <b className="due" style={{ left: x(j.to) }}>{timeText(new Date(j.to))}</b>}
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

const JobList = ({ jobs, now, onOpen, onReady, busy }: { jobs: Job[]; now: number } & Handlers) => (
  <ul className="jobs phone-only">
    {jobs.map((j) => (
      <li key={j.order.order_id}>
        <button type="button" onClick={() => onOpen(j.order)}>
          <span className="row"><b className="grow"><span style={{ fontSize: 20 }}>{j.order.order_id}</span> <small style={{ fontWeight: 500 }}>{j.order.item_summary}</small></b><b style={{ color: j.late ? 'var(--danger)' : undefined, whiteSpace: 'nowrap' }}>{j.left}</b></span>
          <span className={`bar ${j.late ? 'late' : j.tone}`}><i style={{ width: `${Math.min(100, Math.max(45, ((now - j.from) / (j.to - j.from)) * 100))}%` }}><j.icon size={18} aria-hidden />{j.title}</i></span>
        </button>
        {canFinish(j.order) && <Button kind="soft" icon={PackageCheck} style={{ width: '100%', marginTop: 6 }} busy={busy === j.order.order_id} onClick={() => onReady(j.order)}>Food is ready</Button>}
      </li>
    ))}
  </ul>
);

export default function LivePage() {
  const restaurant = useRestaurant();
  const { orders, error, reload } = useKitchen();
  const { data: sales } = useLoad(() => getSales(7), '', 60000);
  const now = useNow();
  const toast = useToast();
  const sound = useSound();
  const [openId, setOpenId] = useState<number>();
  const [pausing, setPausing] = useState(false);
  const [busy, setBusy] = useState<number>();

  const waiting = orders.filter((o) => o.order_status === 'pending').reverse(); // longest wait first
  const jobs = orders.filter((o) => o.order_status !== 'pending').map((order): Job => {
    const { from, to } = span(order, restaurant.average_delivery_time);
    const minutes = Math.round((to - now) / MINUTE);
    const { title, tone } = stateOf(order);
    return { order, from, to, title, tone, late: minutes < 0, left: minutes < 0 ? `${lengthText(-minutes)} late` : `${lengthText(minutes)} left`, icon: { info: Bike, cook: CookingPot, good: PackageCheck }[tone as string] ?? Check };
  }).sort((a, b) => a.to - b.to);
  const late = jobs.filter((j) => j.late).length;
  const today = sales?.days.at(-1);
  const minute = minutesOfDay(new Date(now));
  const hours = openingHours(restaurant.opening_hours);
  const isOpen = isOpenAt(restaurant.opening_hours, minute);
  const opened = orders.find((o) => o.order_id === openId);

  const move = async (order: Order, status: 'confirmed' | 'ready') => {
    setBusy(order.order_id);
    try {
      await setStatus(order.order_id, status);
      toast(`Order ${order.order_id} is ${status === 'ready' ? 'ready' : 'accepted'}`);
    } catch (e) {
      toast(errorText(e), true);
    }
    await reload();
    setBusy(undefined);
  };
  const stop = async (minutes: number) => {
    setPausing(false);
    try {
      await pause(minutes);
      toast(minutes ? 'You get no new orders for now' : 'You take orders again');
    } catch (e) {
      toast(errorText(e), true);
    }
    await reload();
  };
  const facts: [Icon, string, string][] = [
    [ReceiptText, today ? String(today.orders) : ' ', 'orders today'], [Wallet, today ? birr(today.revenue) : ' ', 'sales today'],
    [Timer, sales ? (sales.delivery_minutes === null ? 'No data' : `${sales.delivery_minutes} min`) : ' ', 'average delivery this week'],
  ];

  return (
    <>
      <Head title="Orders" text={[waiting.length && `${waiting.length} new`, `${jobs.length} under way`, late && `${late} late`].filter(Boolean).join(', ')}>
        {error && <Tag tone="bad">Not up to date: {error}</Tag>}
        <Button kind={sound ? 'line' : 'accent'} icon={sound ? Bell : BellOff} aria-pressed={sound} onClick={() => setSound(!sound)}>{sound ? 'Sound on' : 'Turn on sound'}</Button>
        {restaurant.paused ? <Button kind="accent" icon={Play} onClick={() => stop(0)}>Take orders again</Button> : <Button kind="line" icon={Pause} onClick={() => setPausing(true)}>Pause orders</Button>}
        {restaurant.paused ? <Tag tone="bad" icon={Clock3}>Paused{restaurant.paused_until && ` until ${timeText(restaurant.paused_until)}`}</Tag> : hours && <Tag tone={isOpen ? 'good' : 'quiet'} icon={Clock3}>{isOpen ? `Open until ${clockText(hours.to)} ${partOfDay(hours.to)}` : `Closed, opens at ${clockText(hours.from)} ${partOfDay(hours.from)}`}</Tag>}
      </Head>
      <div className="stack">
        <div className="fields" style={{ gap: 14, gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))' }}>
          {facts.map(([I, value, label]) => <div key={label} className="card row" style={{ padding: '14px 16px' }}><span className="avatar" style={{ width: 42, height: 42, borderRadius: 12 }}><I size={21} aria-hidden /></span><span><b className="figure" style={{ fontSize: 25 }}>{value}</b><br /><small>{label}</small></span></div>)}
        </div>
        <div className="grid">
          <section className="card dark c4">
            <h2 style={{ fontSize: 26, marginBottom: 14 }} aria-live="polite">{waiting.length ? plural(waiting.length, 'new order') : 'No new orders'}</h2>
            {waiting.length === 0 && <p style={{ color: 'var(--on-panel)' }}>New orders show up here by themselves. Keep this page open.</p>}
            <div className="stack" style={{ gap: 12 }}>
              {waiting.map((order) => {
                const wait = Math.max(0, Math.round((now - placedAt(order)) / MINUTE));
                return (
                  <article key={order.order_id} className="new">
                    <div className="row"><h3 className="figure grow" style={{ fontSize: 32 }}>{order.order_id}</h3><Tag tone={wait >= 5 ? 'bad' : 'soon'} icon={Clock3}>{wait ? `Waiting ${lengthText(wait)}` : 'Just now'}</Tag></div>
                    <ul>{order.items?.map((item, i) => <li key={i}><span>{item.quantity}</span><div>{item.name}{(item.options.length > 0 || item.note) && <small>{[...item.options.map((o) => o.name), item.note && `“${item.note}”`].filter(Boolean).join(', ')}</small>}</div></li>)}</ul>
                    <p className="small" style={{ marginBottom: 14 }}>{order.payment_method === 'cash' ? 'Cash' : 'Paid'}, {birr(order.food_price)} for food, for {order.customer_name}</p>
                    <div style={{ display: 'flex', gap: 8 }}><Button big icon={Check} style={{ flex: 1 }} busy={busy === order.order_id} onClick={() => move(order, 'confirmed')}>Accept</Button><Button big kind="line" onClick={() => setOpenId(order.order_id)}>Details</Button></div>
                  </article>
                );
              })}
            </div>
          </section>
          <Card title="In the kitchen and on the road" side={<small>From order to promised time. The yellow line is now.</small>} className="c8">
            {jobs.length ? <><Timeline jobs={jobs} now={now} busy={busy} onOpen={(o) => setOpenId(o.order_id)} onReady={(o) => move(o, 'ready')} /><JobList jobs={jobs} now={now} busy={busy} onOpen={(o) => setOpenId(o.order_id)} onReady={(o) => move(o, 'ready')} /></> : <Empty title="Nothing under way" text="Orders you accept are followed here until they arrive." />}
          </Card>
        </div>
      </div>
      {pausing && (
        <Dialog title="Take no new orders?" onClose={() => setPausing(false)}>
          <p>Customers see that you are busy. Orders you already have go on.</p>
          <div className="actions">{([[30, '30 minutes'], [60, '1 hour'], [120, '2 hours'], [720, 'Until tomorrow']] as const).map(([minutes, title]) => <Button key={minutes} kind="soft" onClick={() => stop(minutes)}>{title}</Button>)}</div>
        </Dialog>
      )}
      {opened && <OrderDialog key={opened.order_id} order={opened} onClose={() => setOpenId(undefined)} onChanged={reload} />}
    </>
  );
}
