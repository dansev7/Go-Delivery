import { useState } from 'react';
import { Star } from 'lucide-react';
import { Button, Card, Change, Choice, DayBars, Empty, Fact, Head, Tag, Waiting } from '@shared/ui';
import { useLoad } from '@shared/useLoad';
import { birr, plural } from '../../../../packages/mobile/format';
import { getOrders, getSales, type Order } from '../lib/data';
import { useRestaurant } from '../lib/kitchen';
import { dayName, stateOf, whenText } from '@shared/orders';
import { OrderDialog } from './OrderDialog';

const FILTERS = { all: () => true, delivered: (o: Order) => o.order_status === 'delivered', cancelled: (o: Order) => o.order_status === 'cancelled', unpaid: (o: Order) => !o.placed && o.order_status !== 'cancelled' };
type Filter = keyof typeof FILTERS;

function Orders() {
  const { restaurant_id } = useRestaurant();
  const [filter, setFilter] = useState<Filter>('all');
  const [pages, setPages] = useState(1);
  const [openId, setOpenId] = useState<number>();
  const { data, error, reload } = useLoad(async () => {
    let orders: Order[] = [];
    let more = true;
    for (let page = 0; page < pages && more; page++) {
      const next = await getOrders(restaurant_id, orders.at(-1)?.order_id);
      orders = [...orders, ...next];
      more = next.length === 100;
    }
    return { orders, more };
  }, pages);
  const shown = data?.orders.filter(FILTERS[filter]) ?? [];
  const opened = data?.orders.find((o) => o.order_id === openId);
  return (
    <Card title="Orders" side={<Choice label="Show" value={filter} onChange={setFilter} options={[['all', 'All'], ['delivered', 'Delivered'], ['cancelled', 'Cancelled'], ['unpaid', 'Not paid']]} />}>
      {!data ? <Waiting error={error} retry={reload} /> : shown.length === 0 ? <Empty title="No orders here" /> : (
        <div className="scroll" tabIndex={0} role="region" aria-label="Table, scrolls sideways">
          <table style={{ minWidth: 620 }}>
            <thead><tr><th>Order</th><th>Placed</th><th>Dishes</th><th className="num">Food</th><th>State</th></tr></thead>
            <tbody>
              {shown.map((o) => {
                const state = stateOf(o);
                return <tr key={o.order_id} className="go" onClick={() => setOpenId(o.order_id)}><td><button type="button" className="button soft" style={{ minHeight: 36, padding: '0 12px' }}>{o.order_id}</button></td><td style={{ whiteSpace: 'nowrap' }}>{whenText(o.order_time)}</td><td>{o.item_summary}</td><td className="num">{birr(o.food_price)}</td><td><Tag tone={state.tone}>{state.title}</Tag></td></tr>;
              })}
            </tbody>
          </table>
        </div>
      )}
      {data?.more && <div style={{ textAlign: 'center', marginTop: 16 }}><Button kind="line" onClick={() => setPages(pages + 1)}>Show older orders</Button></div>}
      {opened && <OrderDialog key={opened.order_id} order={opened} onClose={() => setOpenId(undefined)} onChanged={reload} />}
    </Card>
  );
}

export default function SalesPage() {
  const [days, setDays] = useState(30);
  const { data: sales, error, reload } = useLoad(() => getSales(days), days);
  const best = sales?.days.reduce((a, b) => (b.orders > a.orders ? b : a));
  const most = sales?.dishes[0]?.sold ?? 1;
  const average = (t: { revenue: string; orders: number }) => (t.orders ? Number(t.revenue) / t.orders : 0);
  const cancelledShare = (t: { cancelled: number; orders: number }) => (t.cancelled + t.orders ? (t.cancelled / (t.cancelled + t.orders)) * 100 : 0);
  return (
    <>
      <Head title="Sales" text={sales && `${dayName(sales.days[0]!.date)} to today, compared with the ${days} days before`}><Choice label="Period" value={days} onChange={setDays} options={[[7, '7 days'], [30, '30 days'], [90, '90 days']]} /></Head>
      <div className="stack">
        {!sales ? <Waiting error={error} retry={reload} /> : (
          <div className="grid">
            <Fact label="Sales" value={birr(sales.revenue)}><Change now={Number(sales.revenue)} before={Number(sales.before.revenue)} />{Number(sales.commission) > 0 && <p className="small" style={{ marginTop: 8 }}>You get {birr(Number(sales.revenue) - Number(sales.commission))} after {birr(sales.commission)} commission</p>}</Fact>
            <Fact label="Orders" value={String(sales.orders)}><Change now={sales.orders} before={sales.before.orders} /></Fact>
            <Fact label="Average order" value={birr(Math.round(average(sales)))}><Change now={average(sales)} before={average(sales.before)} unit="Br" /></Fact>
            <Fact label="Cancelled" value={`${cancelledShare(sales).toFixed(1)}%`}><span className="small">{plural(sales.cancelled, 'paid order')}</span></Fact>
            <Card title="Orders each day" className="c8" side={best?.orders ? <Tag tone="good" icon={Star}>Best: {dayName(best.date, true)}, {plural(best.orders, 'order')}</Tag> : undefined}>
              <DayBars label="Orders each day" days={sales.days.map((d, i) => ({ key: d.date, name: i === sales.days.length - 1 ? 'Today' : dayName(d.date), value: d.orders, tip: `${plural(d.orders, 'order')}, ${birr(d.revenue)}` }))} />
            </Card>
            <Card title="What sells" className="c4">
              {sales.dishes.length === 0 ? <p className="small">Nothing sold in this period.</p> : <ul className="stack" style={{ gap: 14 }}>{sales.dishes.map((d) => <li key={d.name}><div className="row" style={{ marginBottom: 6 }}><b className="grow">{d.name}</b><span>{d.sold} sold</span></div><span className="meter"><i style={{ width: `${(d.sold / most) * 100}%` }} /></span></li>)}</ul>}
            </Card>
          </div>
        )}
        <Orders />
      </div>
    </>
  );
}
