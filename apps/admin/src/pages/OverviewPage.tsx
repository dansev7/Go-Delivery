import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Phone, Star } from 'lucide-react';
import { dayName } from '@shared/orders';
import { Button, Card, Change, Choice, DayBars, Empty, Fact, Head, Photo, Tag, Waiting } from '@shared/ui';
import { useLive } from '@shared/useLive';
import { useLoad } from '@shared/useLoad';
import { birr, plural } from '../../../../packages/mobile/format';
import { getOrders, getOverview, type Order } from '../lib/data';
import { PROBLEMS } from '../lib/problems';
import { OrderDialog } from './OrderDialog';

const minutes = (n: number | null) => (n === null ? 'No data' : `${n} min`);
const PERIOD = { 1: 'yesterday', 7: 'the 7 days before', 30: 'the 30 days before', 90: 'the 90 days before' };

function NeedsYou({ orders, count, now, onChanged }: { orders: Order[]; count: number; now: number; onChanged: () => unknown }) {
  const [openId, setOpenId] = useState<number>();
  const opened = orders.find((o) => o.order_id === openId);
  return (
    <Card title="Needs you" className="c4" side={count > 0 ? <Link to="/orders?show=problem">See all {count}</Link> : undefined}>
      {orders.length === 0 && <Empty title="All is well" text="Late orders, unanswered ones and refunds show up here." />}
      <ul className="list">
        {orders.slice(0, 5).map((o) => {
          const { title, icon: I, what, call } = PROBLEMS[o.problem!];
          const { title: callTitle, phone } = call(o);
          return (
            <li key={o.order_id} className="row" style={{ alignItems: 'start' }}>
              <span className="avatar" style={{ width: 38, height: 38, borderRadius: 11, background: 'var(--danger-bg)', color: 'var(--danger)' }}><I size={19} aria-hidden /></span>
              <div className="grow"><b>{title}, order {o.order_id}</b><br /><small>{o.restaurant_name}. {what(o, now)}</small><div className="actions" style={{ marginTop: 6 }}><Button kind="soft" style={{ minHeight: 38, padding: '0 12px' }} onClick={() => setOpenId(o.order_id)}>Open</Button>{phone && <a className="row" style={{ gap: 6 }} href={`tel:${phone}`}><Phone size={16} aria-hidden />{callTitle}</a>}</div></div>
            </li>
          );
        })}
      </ul>
      {opened && <OrderDialog key={opened.order_id} order={opened} onClose={() => setOpenId(undefined)} onChanged={onChanged} />}
    </Card>
  );
}

export default function OverviewPage() {
  const [days, setDays] = useState<keyof typeof PERIOD>(7);
  const { data, error, reload } = useLoad(async () => {
    const [overview, problems] = await Promise.all([getOverview(days), getOrders('problem')]);
    return { overview, problems, now: Date.now() };
  }, days, 15000);
  useLive(() => void reload());
  const o = data?.overview;
  const riders = o?.riders;
  const team = riders ? riders.delivering + riders.free + riders.off_duty : 0;
  const best = o?.days.reduce((a, b) => (b.orders > a.orders ? b : a));
  return (
    <>
      <Head title="Overview" text={`Compared with ${PERIOD[days]}`}>{data && error && <Tag tone="bad">Not up to date: {error}</Tag>}<Choice label="Period" value={days} onChange={setDays} options={[[1, 'Today'], [7, '7 days'], [30, '30 days'], [90, '90 days']]} /></Head>
      {!o || !riders ? <Waiting error={error} retry={reload} /> : (
        <div className="grid">
          <section className="card dark fact c3"><p style={{ color: 'var(--on-panel)', fontWeight: 600, fontSize: 15 }}>Orders</p><p className="figure" style={{ fontSize: 58 }}>{o.orders.toLocaleString('en')}</p><Change now={o.orders} before={o.before.orders} /></section>
          <Fact label="Food sold" value={birr(o.revenue)}><Change now={Number(o.revenue)} before={Number(o.before.revenue)} /><p className="small" style={{ marginTop: 8 }}>{Number(o.result) < 0 ? `Costs you ${birr(-Number(o.result))}` : `You keep ${birr(o.result)}`} after rider pay</p></Fact>
          <Fact label="Average delivery" value={minutes(o.delivery_minutes)}>{o.delivery_minutes !== null && o.before.delivery_minutes !== null ? <Change now={o.delivery_minutes} before={o.before.delivery_minutes} unit="min" lessIsBetter /> : <span className="small">From paid to delivered</span>}</Fact>
          <Fact label="Customers" value={o.customers.toLocaleString('en')}><p className="small">{o.new_customers} new, {plural(o.cancelled, 'paid order')} cancelled</p></Fact>
          {days > 1 && (
            <Card title="Orders each day" className="c8" side={best?.orders ? <Tag tone="good" icon={Star}>Best: {dayName(best.date, true)}, {plural(best.orders, 'order')}</Tag> : undefined}>
              <DayBars label="Orders each day" days={o.days.map((d, i) => ({ key: d.date, name: i === o.days.length - 1 ? 'Today' : dayName(d.date), value: d.orders, tip: `${plural(d.orders, 'order')}, ${birr(d.revenue)}` }))} />
            </Card>
          )}
          {days === 1 && (
            <Card title="Riders now" className="c8" side={<Link to="/riders">All riders</Link>}><Riders {...riders} team={team} /></Card>
          )}
          <NeedsYou orders={data.problems} count={o.problems} now={data.now} onChanged={reload} />
          <Card title="Restaurants, by orders" className={days > 1 ? 'c8' : ''} side={<Link to="/restaurants">All restaurants</Link>}>
            <div className="scroll" tabIndex={0} role="region" aria-label="Table, scrolls sideways">
              <table style={{ minWidth: 640 }}>
                <thead><tr><th>Restaurant</th><th className="num">Orders</th><th className="num">Food sold</th><th className="num">Accepts in</th><th className="num">Delivered in</th><th className="num">Rating</th></tr></thead>
                <tbody>
                  {o.restaurants.map((r) => <tr key={r.restaurant_id}><td><span className="row"><Photo image={r.image} width={44} height={44} /><span><b>{r.name}</b><br /><small>{r.location}</small></span></span></td><td className="num">{r.orders}</td><td className="num">{birr(r.revenue)}</td><td className="num">{r.accept_minutes === null ? <small>No data</small> : minutes(r.accept_minutes)}</td><td className="num">{r.delivery_minutes === null ? <small>No data</small> : minutes(r.delivery_minutes)}</td><td className="num">{r.rating_count ? Number(r.rating).toFixed(1) : <small>None</small>}</td></tr>)}
                </tbody>
              </table>
            </div>
          </Card>
          {days > 1 && <Card title="Riders now" className="c4" side={<Link to="/riders">All riders</Link>}><Riders {...riders} team={team} /></Card>}
        </div>
      )}
    </>
  );
}

function Riders({ delivering, free, off_duty, team }: { delivering: number; free: number; off_duty: number; team: number }) {
  if (!team) return <p className="small">No riders yet. Add one under Riders.</p>;
  const parts: [string, number, string][] = [['delivering', delivering, 'var(--chart)'], ['free', free, 'var(--accent)'], ['off duty', off_duty, 'var(--border-strong)']];
  return (
    <>
      <div aria-hidden style={{ display: 'flex', gap: 2, height: 14, borderRadius: 7, overflow: 'hidden' }}>{parts.map(([name, n, background]) => n > 0 && <span key={name} style={{ flex: n, background }} />)}</div>
      <ul style={{ display: 'grid', gap: 10, marginTop: 16 }}>{parts.map(([name, n, background]) => <li key={name} className="row"><span aria-hidden style={{ width: 14, height: 14, borderRadius: 5, background }} /><span className="grow">{name[0]!.toUpperCase() + name.slice(1)}</span><b>{n}</b></li>)}</ul>
    </>
  );
}
