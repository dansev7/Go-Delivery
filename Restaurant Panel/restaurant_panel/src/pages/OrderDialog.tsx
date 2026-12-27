import { useState } from 'react';
import { CookingPot, Phone } from 'lucide-react';
import { errorText } from '@shared/api';
import { Button, Confirm, Dialog, Tag, useToast } from '@shared/ui';
import { birr } from '../../../../mobile-shared/format';
import { timeText } from '../../../../mobile-shared/time';
import { deleteOrder, setStatus, type Order, type OrderStatus } from '../lib/data';
import { canCancel, canDelete, stateOf, whenText } from '../lib/orders';

/** Everything about one order, and what the restaurant can still do with it */
export function OrderDialog({ order, onClose, onChanged }: { order: Order; onClose: () => void; onChanged: () => unknown }) {
  const toast = useToast();
  const [asking, setAsking] = useState<'cancel' | 'delete'>();
  const [busy, setBusy] = useState(false);
  const state = stateOf(order);

  const run = async (work: () => Promise<unknown>, done: string) => {
    setBusy(true);
    try {
      await work();
      toast(done);
    } catch (e) {
      toast(errorText(e), true);
    }
    await onChanged();
    setBusy(false);
    onClose();
  };
  const move = (status: OrderStatus, done: string) => run(() => setStatus(order.order_id, status), done);

  if (asking === 'delete') return <Confirm title={`Delete order ${order.order_id}?`} text="Nobody paid for this order. It disappears from your list for good." action="Delete order" onClose={onClose} onYes={() => run(() => deleteOrder(order.order_id), `Order ${order.order_id} is deleted`)} />;
  if (asking === 'cancel') return <Confirm title={`Cancel order ${order.order_id}?`} text={order.payment_status === 'paid' ? `The customer paid ${birr(Number(order.total_price) + Number(order.delivery_fee))} and has to get it back from the office. You cannot undo this.` : 'You cannot undo this.'} action="Cancel order" onClose={onClose} onYes={() => move('cancelled', `Order ${order.order_id} is cancelled`)} />;

  const steps: [string, string | null][] = [['Ordered', order.order_time], ['Paid', order.paid_at], ['Accepted', order.confirmed_at], ['Picked up', order.picked_up_at], ['Delivered', order.delivery_time]];
  return (
    <Dialog title={`Order ${order.order_id}`} onClose={onClose}>
      <div className="actions"><Tag tone={state.tone}>{state.title}</Tag><span>{whenText(order.order_time)}, for {order.customer_name}</span></div>
      <ul className="list">
        {order.items?.map((item, i) => <li key={i} className="row"><b style={{ minWidth: 26 }}>{item.quantity}</b><span className="grow">{item.name}</span><span>{birr(Number(item.price) * item.quantity)}</span></li>)}
        <li className="row"><b className="grow">Total for the food</b><b>{birr(order.total_price)}</b></li>
      </ul>
      <div className="fields" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(80px, 1fr))' }}>
        {steps.map(([title, at]) => at && <div key={title}><small>{title}</small><br /><b>{timeText(at)}</b></div>)}
        {order.promised_at && !order.delivery_time && order.order_status !== 'cancelled' && <div><small>Promised</small><br /><b>{timeText(order.promised_at)}</b></div>}
      </div>
      <p><small>Goes to</small><br />{order.delivery_address}</p>
      {order.rider_name && <p className="row"><span className="grow"><small>Rider</small><br /><b>{order.rider_name}</b></span>{order.rider_phone && <a className="button soft" href={`tel:${order.rider_phone}`}><Phone size={18} aria-hidden />{order.rider_phone}</a>}</p>}
      {(canCancel(order) || canDelete(order)) && (
        <div className="actions">
          {order.payment_status === 'paid' && order.order_status === 'pending' && <Button busy={busy} onClick={() => move('confirmed', `Order ${order.order_id} is accepted`)}>Accept</Button>}
          {order.payment_status === 'paid' && order.order_status === 'confirmed' && <Button busy={busy} icon={CookingPot} onClick={() => move('preparing', `Cooking order ${order.order_id}`)}>Start cooking</Button>}
          {canCancel(order) && <Button kind="danger" disabled={busy} onClick={() => setAsking('cancel')}>Cancel order</Button>}
          {canDelete(order) && <Button kind="line" disabled={busy} onClick={() => setAsking('delete')}>Delete</Button>}
        </div>
      )}
    </Dialog>
  );
}
