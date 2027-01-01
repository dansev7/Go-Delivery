import { Link } from 'react-router-dom';
import { Card, Empty, Head, Photo, TimePlate, Tag, Waiting } from '@shared/ui';
import { useLive } from '@shared/useLive';
import { useLoad } from '@shared/useLoad';
import { whenText } from '@shared/orders';
import { birr } from '../../../../packages/mobile/format';
import { timeText } from '../../../../packages/mobile/time';
import { getOrders, isActive, needsPayment, type Order } from '../lib/data';
import { useTitle } from '../parts/Layout';

const NOW: Record<string, string> = { pending: 'Waiting for the restaurant', confirmed: 'Accepted', preparing: 'Being cooked', ready: 'Ready for the rider', on_the_way: 'On the way' };
const State = ({ order: o }: { order: Order }) => (needsPayment(o) ? <Tag tone="soon">Not paid yet</Tag> : o.order_status === 'cancelled' ? <Tag tone="bad">{o.payment_status === 'refunded' ? 'Money returned' : 'Cancelled'}</Tag> : o.order_status === 'delivered' ? <Tag tone="good">Delivered</Tag> : <Tag tone="info">{NOW[o.order_status]}</Tag>);

export default function OrdersPage() {
  useTitle('Your orders');
  const { data, error, reload } = useLoad(getOrders, '', 30000);
  useLive(() => void reload());
  const live = data?.filter((o) => isActive(o) || needsPayment(o)) ?? [];
  const past = data?.filter((o) => !live.includes(o)) ?? [];
  return (
    <div className="wide page">
      <Head title="Your orders" />
      {!data ? <Waiting error={error} retry={reload} /> : data.length === 0 ? <Card><Empty title="No orders yet" text="Your first one shows up here."><Link className="button" to="/food">Find food</Link></Empty></Card> : (
        <div className="stack">
          {live.map((o) => <Link key={o.order_id} to={`/orders/${o.order_id}`} className="card row" style={{ color: 'var(--text)', textDecoration: 'none', fontWeight: 400 }}>{o.promised_at ? <TimePlate size={92} time={timeText(o.promised_at)} label="at yours" /> : <Photo image={o.restaurant_image} width={92} height={92} />}<span className="grow"><b style={{ fontSize: 20 }}>{o.restaurant_name}</b><br />{o.item_summary}<br /><span style={{ display: 'inline-block', marginTop: 6 }}><State order={o} /></span></span></Link>)}
          {past.length > 0 && <Card title={live.length ? 'Before' : undefined}><ul className="list">{past.map((o) => <li key={o.order_id}><Link to={`/orders/${o.order_id}`} className="row" style={{ color: 'var(--text)', textDecoration: 'none', fontWeight: 400, flexWrap: 'wrap' }}><Photo image={o.restaurant_image} width={56} height={56} /><span className="grow" style={{ minWidth: 180 }}><b>{o.restaurant_name}</b><br /><small>{o.item_summary}, {whenText(o.order_time)}</small></span><State order={o} /><b>{birr(o.total_price)}</b></Link></li>)}</ul></Card>}
        </div>
      )}
    </div>
  );
}
