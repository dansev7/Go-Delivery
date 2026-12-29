import { useState } from 'react';
import { Phone } from 'lucide-react';
import { CancelOrder } from '@shared/CancelOrder';
import { OrderContents } from '@shared/OrderContents';
import { canCancel, canDelete, stateOf, whenText, type OrderStatus } from '@shared/orders';
import { Button, Confirm, Dialog, Tag } from '@shared/ui';
import { birr } from '../../../../packages/mobile/format';
import { deleteOrder, markRefunded, refund, setStatus, type Order } from '../lib/data';
import { PROBLEMS } from '../lib/problems';
import { useSave } from '../lib/useSave';

const NEXT: Partial<Record<OrderStatus, [OrderStatus, string]>> = {
  pending: ['confirmed', 'Accept for the restaurant'], confirmed: ['preparing', 'Mark as cooking'], preparing: ['ready', 'Mark as ready'], ready: ['on_the_way', 'Mark as picked up'], on_the_way: ['delivered', 'Mark as delivered'],
};

export function OrderDialog({ order, onClose, onChanged }: { order: Order; onClose: () => void; onChanged: () => unknown }) {
  const { busy, save } = useSave();
  const [asking, setAsking] = useState<'cancel' | 'delete' | 'refund' | 'record'>();
  const state = stateOf(order);
  const total = birr(order.total_price);
  const next = order.placed && (order.rider_name || order.order_status !== 'ready') ? NEXT[order.order_status] : undefined;
  const run = async (work: () => Promise<unknown>, done: string) => {
    await save(work, done);
    await onChanged();
    onClose();
  };

  const cancelledAndPaid = order.payment_status === 'paid' && order.order_status === 'cancelled';
  const refundRuns = order.refund_status === 'initiated' || order.refund_status === 'processing';
  const canRefund = cancelledAndPaid && Boolean(order.payment_ref) && (order.refund_status === null || order.refund_status === 'reversed');

  if (asking === 'refund') return <Confirm title={`Send ${total} back to ${order.customer_name}?`} text="Chapa returns the full amount from your Chapa balance. You cannot undo this." action={`Refund ${total}`} onClose={() => setAsking(undefined)} onYes={() => run(() => refund(order.order_id), `Chapa is returning ${total}`)} />;
  if (asking === 'record') return <Confirm title={`Does ${order.customer_name} have ${total} back?`} text="This only records it and sends no money. Use it when you returned the money another way, or when the Chapa dashboard already shows the refund." action="Yes, record it" onClose={() => setAsking(undefined)} onYes={() => run(() => markRefunded(order.order_id), `Order ${order.order_id} is marked as refunded`)} />;
  if (asking === 'cancel') return <CancelOrder title={`Cancel order ${order.order_id}?`} text={order.payment_status === 'paid' ? `The customer paid ${total}. Then refund it: the customer always gets everything back.` : 'No money was paid for this order yet.'} onClose={() => setAsking(undefined)} onYes={(reason) => run(() => setStatus(order.order_id, 'cancelled', reason), `Order ${order.order_id} is cancelled`)} />;
  if (asking === 'delete') return <Confirm title={`Delete order ${order.order_id}?`} text="Nobody paid for this order. It is removed for good." action="Delete order" onClose={() => setAsking(undefined)} onYes={() => run(() => deleteOrder(order.order_id), `Order ${order.order_id} is deleted`)} />;

  const people: [string, string, string | null][] = [['Restaurant', order.restaurant_name, order.restaurant_phone], ['Customer', order.customer_name, order.customer_phone]];
  if (order.rider_name) people.push(['Rider', order.rider_name, order.rider_phone]);
  return (
    <Dialog title={`Order ${order.order_id}`} onClose={onClose}>
      <div className="actions"><Tag tone={state.tone}>{state.title}</Tag>{order.problem && <Tag tone="bad" icon={PROBLEMS[order.problem].icon}>{PROBLEMS[order.problem].title}</Tag>}<span>{whenText(order.order_time)}</span></div>
      <OrderContents order={order} />
      <p><small>Goes to (the rider earns {birr(order.delivery_fee)})</small><br />{order.delivery_address}{order.note && <><br />“{order.note}”</>}{order.latitude !== null && <><br /><a href={`https://www.google.com/maps/search/?api=1&query=${order.latitude},${order.longitude}`} target="_blank" rel="noreferrer">See the spot on a map</a></>}</p>
      <ul className="list">
        {people.map(([role, name, phone]) => <li key={role} className="row"><span className="grow"><small>{role}</small><br /><b>{name}</b></span>{phone && <a className="button soft" href={`tel:${phone}`}><Phone size={18} aria-hidden />{phone}</a>}</li>)}
      </ul>
      {refundRuns && <p><Tag tone="info">Refund under way</Tag> Chapa is returning {total}. This can take a while; the order updates by itself.</p>}
      {order.payment_status === 'paid' && order.refund_status === 'reversed' && <p className="problem">Chapa could not return the money: it is back in your Chapa balance. You can try again.</p>}
      {cancelledAndPaid && order.refund_status === 'sending' && <p className="problem">It is not clear whether Chapa made this refund. Look in the Chapa dashboard first.</p>}
      <div className="actions">
        {canRefund && <Button busy={busy} onClick={() => setAsking('refund')}>Refund {total}</Button>}
        {cancelledAndPaid && !refundRuns && <Button kind="line" disabled={busy} onClick={() => setAsking('record')}>Already returned</Button>}
        {next && <Button kind="line" busy={busy} onClick={() => run(() => setStatus(order.order_id, next[0]), `Order ${order.order_id} is updated`)}>{next[1]}</Button>}
        {(canCancel(order) || order.order_status === 'on_the_way') && <Button kind="danger" disabled={busy} onClick={() => setAsking('cancel')}>Cancel order</Button>}
        {canDelete(order) && <Button kind="line" disabled={busy} onClick={() => setAsking('delete')}>Delete</Button>}
      </div>
    </Dialog>
  );
}
