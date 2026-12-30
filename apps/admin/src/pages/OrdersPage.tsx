import { useDeferredValue, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { stateOf, whenText } from '@shared/orders';
import { Button, Card, Choice, Empty, Head, SearchBox, Tag, Waiting } from '@shared/ui';
import { useLive } from '@shared/useLive';
import { useLoad } from '@shared/useLoad';
import { birr } from '../../../../packages/mobile/format';
import { getOrders, PAGE, type Order, type OrderFilter } from '../lib/data';
import { PROBLEMS } from '../lib/problems';
import { OrderDialog } from './OrderDialog';

const FILTERS: [OrderFilter, string][] = [['problem', 'Need you'], ['active', 'Under way'], ['all', 'All'], ['delivered', 'Delivered'], ['cancelled', 'Cancelled'], ['unpaid', 'Not paid']];

export default function OrdersPage() {
  const [params, setParams] = useSearchParams();
  const wanted = params.get('show');
  const filter = FILTERS.find(([f]) => f === wanted)?.[0] ?? 'active';
  const [search, setSearch] = useState('');
  const [pages, setPages] = useState(1);
  const query = useDeferredValue(search.trim());
  const { data, error, reload } = useLoad(async () => {
    let orders: Order[] = [];
    let more = true;
    for (let page = 0; page < pages && more; page++) {
      const next = await getOrders(filter, query, orders.at(-1)?.order_id);
      orders = [...orders, ...next];
      more = next.length === PAGE;
    }
    return { orders, more, now: Date.now() };
  }, `${filter} ${pages} ${query}`, 15000);
  useLive(() => void reload());
  const [openId, setOpenId] = useState<number>();
  const opened = data?.orders.find((o) => o.order_id === openId);

  return (
    <>
      <Head title="Orders"><SearchBox label="Number, customer or restaurant" value={search} onChange={(s) => { setSearch(s); setPages(1); }} /></Head>
      <div className="stack">
        <div><Choice label="Show" value={filter} onChange={(f) => { setParams({ show: f }, { replace: true }); setPages(1); }} options={FILTERS} /></div>
        {!data ? <Waiting error={error} retry={reload} /> : (
          <Card>
            {data.orders.length === 0 ? <Empty title={query ? 'No order matches' : filter === 'problem' ? 'Nothing needs you' : 'No orders here'} text={filter === 'problem' && !query ? 'Late orders, unanswered ones and refunds show up here.' : undefined} /> : (
              <div className="scroll" tabIndex={0} role="region" aria-label="Table, scrolls sideways">
                <table style={{ minWidth: 820 }}>
                  <thead><tr><th>Order</th><th>Placed</th><th>Restaurant</th><th>Customer</th><th>Rider</th><th className="num">Total</th><th>State</th></tr></thead>
                  <tbody>
                    {data.orders.map((o) => {
                      const state = stateOf(o);
                      return (
                        <tr key={o.order_id} className="go" onClick={() => setOpenId(o.order_id)}>
                          <td><button type="button" className="button soft" style={{ minHeight: 36, padding: '0 12px' }}>{o.order_id}</button></td>
                          <td style={{ whiteSpace: 'nowrap' }}>{whenText(o.order_time)}</td><td>{o.restaurant_name}</td><td>{o.customer_name}</td><td>{o.rider_name ?? <small>None</small>}</td>
                          <td className="num">{birr(o.total_price)}{o.payment_method === 'cash' && <><br /><small>cash</small></>}</td>
                          <td>{o.problem ? <><Tag tone="bad" icon={PROBLEMS[o.problem].icon}>{PROBLEMS[o.problem].title}</Tag><br /><small>{PROBLEMS[o.problem].what(o, data.now)}</small></> : <Tag tone={state.tone}>{state.title}</Tag>}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
            {data.more && <div style={{ textAlign: 'center', marginTop: 16 }}><Button kind="line" onClick={() => setPages(pages + 1)}>Show older orders</Button></div>}
          </Card>
        )}
      </div>
      {opened && <OrderDialog key={opened.order_id} order={opened} onClose={() => setOpenId(undefined)} onChanged={reload} />}
    </>
  );
}
