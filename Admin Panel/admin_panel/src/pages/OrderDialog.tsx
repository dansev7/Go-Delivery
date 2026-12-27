import { useState } from 'react';
import { Phone } from 'lucide-react';
import { OrderContents } from '@shared/OrderContents';
import { canCancel, canDelete, stateOf, whenText, type OrderStatus } from '@shared/orders';
import { Button, Confirm, Dialog, Tag } from '@shared/ui';
import { birr } from '../../../../mobile-shared/format';
import { deleteOrder, markRefunded, setStatus, type Order } from '../lib/data';
import { PROBLEMS } from '../lib/problems';
import { useSave } from '../lib/useSave';

const NEXT: Partial<Record<OrderStatus, [OrderStatus, string]>> = {
  pending: ['confirmed', 'Accept for the restaurant'], confirmed: ['preparing', 'Mark as cooking'], preparing: ['on_the_way', 'Mark as picked up'], on_the_way: ['delivered', 'Mark as delivered'],
};

export function OrderDialog({ order, onClose, onChanged }: { order: Order; onClose: () => void; onChanged: () => unknown }) {
  const { busy, save } = useSave();
  const [asking, setAsking] = useState<'cancel' | 'delete' | 'refund'>();
  const state = stateOf(order);
  const total = birr(Number(order.total_price) + Number(order.delivery_fee));
  const next = order.payment_status === 'paid' && (order.rider_name || order.order_status !== 'preparing') ? NEXT[order.order_status] : undefined;
  const run = async (work: () => Promise<unknown>, done: string) => {
    await save(work, done);
    await onChanged();
    onClose();
  };

  if (asking === 'refund') return <Confirm title={`Is ${total} back with ${order.customer_name}?`} text="This only records it. Send the money back in the Chapa dashboard first." action="Yes, it is refunded" onClose={() => setAsking(undefined)} onYes={() => run(() => markRefunded(order.order_id), `Order ${order.order_id} is marked as refunded`)} />;
  if (asking === 'cancel') return <Confirm title={`Cancel order ${order.order_id}?`} text={order.payment_status === 'paid' ? `The customer paid ${total}. The order moves to Need you until you mark it as refunded.` : 'Nobody has paid for this order.'} action="Cancel order" onClose={() => setAsking(undefined)} onYes={() => run(() => setStatus(order.order_id, 'cancelled'), `Order ${order.order_id} is cancelled`)} />;
  if (asking === 'delete') return <Confirm title={`Delete order ${order.order_id}?`} text="Nobody paid for this order. It is removed for good." action="Delete order" onClose={() => setAsking(undefined)} onYes={() => run(() => deleteOrder(order.order_id), `Order ${order.order_id} is deleted`)} />;

  const people: [string, string, string | null][] = [['Restaurant', order.restaurant_name, order.restaurant_phone], ['Customer', order.customer_name, order.customer_phone]];
  if (order.rider_name) people.push(['Rider', order.rider_name, order.rider_phone]);
  return (
    <Dialog title={`Order ${order.order_id}`} onClose={onClose}>
      <div className="actions"><Tag tone={state.tone}>{state.title}</Tag>{order.problem && <Tag tone="bad" icon={PROBLEMS[order.problem].icon}>{PROBLEMS[order.problem].title}</Tag>}<span>{whenText(order.order_time)}</span></div>
      <OrderContents order={order} />
      <p><small>Delivery {birr(order.delivery_fee)}, to</small><br />{order.delivery_address}</p>
      <ul className="list">
        {people.map(([role, name, phone]) => <li key={role} className="row"><span className="grow"><small>{role}</small><br /><b>{name}</b></span>{phone && <a className="button soft" href={`tel:${phone}`}><Phone size={18} aria-hidden />{phone}</a>}</li>)}
      </ul>
      <div className="actions">
        {order.payment_status === 'paid' && order.order_status === 'cancelled' && <Button busy={busy} onClick={() => setAsking('refund')}>Mark as refunded</Button>}
        {next && <Button kind="line" busy={busy} onClick={() => run(() => setStatus(order.order_id, next[0]), `Order ${order.order_id} is updated`)}>{next[1]}</Button>}
        {(canCancel(order) || order.order_status === 'on_the_way') && <Button kind="danger" disabled={busy} onClick={() => setAsking('cancel')}>Cancel order</Button>}
        {canDelete(order) && <Button kind="line" disabled={busy} onClick={() => setAsking('delete')}>Delete</Button>}
      </div>
    </Dialog>
  );
}
