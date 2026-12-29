import { useState } from 'react';
import { CookingPot, PackageCheck, Phone } from 'lucide-react';
import { errorText } from '@shared/api';
import { Button, Confirm, Dialog, Tag, useToast } from '@shared/ui';
import { birr } from '../../../../packages/mobile/format';
import { deleteOrder, setStatus, type Order } from '../lib/data';
import { CancelOrder } from '@shared/CancelOrder';
import { OrderContents } from '@shared/OrderContents';
import { canCancel, canDelete, stateOf, whenText, type OrderStatus } from '@shared/orders';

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
  if (asking === 'cancel') return <CancelOrder title={`Cancel order ${order.order_id}?`} text={order.payment_status === 'paid' ? `The customer paid ${birr(order.total_price)} and gets all of it back. You cannot undo this.` : 'You cannot undo this.'} onClose={() => setAsking(undefined)} onYes={(reason) => run(() => setStatus(order.order_id, 'cancelled', reason), `Order ${order.order_id} is cancelled`)} />;

  return (
    <Dialog title={`Order ${order.order_id}`} onClose={onClose}>
      <div className="actions"><Tag tone={state.tone}>{state.title}</Tag><span>{whenText(order.order_time)}, for {order.customer_name}</span></div>
      <OrderContents order={order} />
      <p><small>Goes to</small><br />{order.delivery_address}{order.note && <><br />“{order.note}”</>}</p>
      {order.rider_name && <p className="row"><span className="grow"><small>Rider</small><br /><b>{order.rider_name}</b></span>{order.rider_phone && <a className="button soft" href={`tel:${order.rider_phone}`}><Phone size={18} aria-hidden />{order.rider_phone}</a>}</p>}
      {(canCancel(order) || canDelete(order)) && (
        <div className="actions">
          {order.placed && order.order_status === 'pending' && <Button busy={busy} onClick={() => move('confirmed', `Order ${order.order_id} is accepted`)}>Accept</Button>}
          {order.order_status === 'confirmed' && <Button kind="line" busy={busy} icon={CookingPot} onClick={() => move('preparing', `Cooking order ${order.order_id}`)}>Start cooking</Button>}
          {['confirmed', 'preparing'].includes(order.order_status) && <Button busy={busy} icon={PackageCheck} onClick={() => move('ready', `Order ${order.order_id} is ready`)}>Food is ready</Button>}
          {canCancel(order) && <Button kind="danger" disabled={busy} onClick={() => setAsking('cancel')}>Cancel order</Button>}
          {canDelete(order) && <Button kind="line" disabled={busy} onClick={() => setAsking('delete')}>Delete</Button>}
        </div>
      )}
    </Dialog>
  );
}
