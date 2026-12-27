import { birr } from '../mobile-shared/format';
import { stepsOf, type Order } from './orders';

/** The dishes, the total and the time of every step */
export const OrderContents = ({ order }: { order: Order }) => (
  <>
    <ul className="list">
      {order.items?.map((item, i) => <li key={i} className="row"><b style={{ minWidth: 26 }}>{item.quantity}</b><span className="grow">{item.name}</span><span>{birr(Number(item.price) * item.quantity)}</span></li>)}
      <li className="row"><b className="grow">Total for the food</b><b>{birr(order.total_price)}</b></li>
    </ul>
    <div className="fields" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(80px, 1fr))' }}>
      {stepsOf(order).map(({ title, at }) => <div key={title}><small>{title}</small><br /><b>{at}</b></div>)}
    </div>
  </>
);
