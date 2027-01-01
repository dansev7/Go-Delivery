import { birr } from '../../../../packages/mobile/format';

/** How the total comes about. Lines without an amount are left out. */
export const Sum = ({ food, discount, fee, total, code }: { food: string; discount: string; fee: string; total: string; code?: string | null }) => (
  <div className="sum">
    <div><span>Food</span><span>{birr(food)}</span></div>
    {Number(discount) > 0 && <div style={{ color: 'var(--success)', fontWeight: 600 }}><span>Discount{code && `, ${code}`}</span><span>-{birr(discount)}</span></div>}
    {Number(fee) > 0 && <div><span>Delivery</span><span>{birr(fee)}</span></div>}
    <div className="all"><span>Total</span><span>{birr(total)}</span></div>
  </div>
);
