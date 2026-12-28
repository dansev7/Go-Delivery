import { birr } from '../mobile-shared/format';
import { cancelText, stepsOf, type Order } from './orders';

/** The dishes with their options, how the total comes about, and the time of every step */
export const OrderContents = ({ order }: { order: Order }) => {
  const sum: [string, string, boolean][] = [
    ['Food', birr(order.food_price), true],
    [order.promo_code ? `Discount, ${order.promo_code}` : 'Discount', `-${birr(order.discount)}`, Number(order.discount) > 0],
    ['Delivery', birr(order.customer_fee), Number(order.customer_fee) > 0],
  ];
  const parts = sum.filter(([, , shown]) => shown);
  return (
    <>
      {cancelText(order) && <p className="problem">{cancelText(order)}</p>}
      <ul className="list">
        {order.items?.map((item, i) => (
          <li key={i} className="row" style={{ alignItems: 'start' }}>
            <b style={{ minWidth: 26 }}>{item.quantity}</b>
            <span className="grow">{item.name}{item.options.length > 0 && <><br /><small>{item.options.map((o) => o.name).join(', ')}</small></>}{item.note && <><br /><small>“{item.note}”</small></>}</span>
            <span>{birr(Number(item.price) * item.quantity)}</span>
          </li>
        ))}
        {parts.length > 1 && parts.map(([title, value]) => <li key={title} className="row"><span className="grow">{title}</span><span>{value}</span></li>)}
        <li className="row"><b className="grow">{order.payment_method === 'cash' ? 'Total, in cash' : 'Total'}</b><b>{birr(order.total_price)}</b></li>
      </ul>
      <div className="fields" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(80px, 1fr))' }}>
        {stepsOf(order).map(({ title, at }) => <div key={title}><small>{title}</small><br /><b>{at}</b></div>)}
      </div>
    </>
  );
};
