import { Bike, Clock3, Store, Undo2 } from 'lucide-react';
import { birr } from '../../../../mobile-shared/format';
import { lengthText, number } from '@shared/orders';
import type { Icon } from '@shared/ui';
import type { Order, Problem } from './data';

const first = (name: string | null) => name?.split(' ')[0] ?? 'the rider';
const paid = (o: Order) => birr(Number(o.total_price) + Number(o.delivery_fee));
type Call = { title: string; phone: string | null };

/** What is wrong with an order, in words, and who to call about it */
export const PROBLEMS: Record<Problem, { title: string; icon: Icon; what: (o: Order, now: number) => string; call: (o: Order) => Call }> = {
  late: {
    title: 'Running late', icon: Clock3,
    what: (o, now) => `${lengthText(Math.max(1, Math.round((now - number(o.promised_at!)) / 60000)))} late${o.rider_name ? `, with ${first(o.rider_name)}` : ', no rider yet'}`,
    call: (o) => (o.rider_name ? { title: `Call ${first(o.rider_name)}`, phone: o.rider_phone } : { title: 'Call the restaurant', phone: o.restaurant_phone }),
  },
  not_accepted: {
    title: 'Not accepted', icon: Store,
    what: (o, now) => `Paid ${lengthText(Math.round((now - number(o.paid_at ?? o.order_time)) / 60000))} ago, no answer`,
    call: (o) => ({ title: 'Call the restaurant', phone: o.restaurant_phone }),
  },
  no_rider: {
    title: 'No rider', icon: Bike,
    what: (o, now) => `Accepted ${lengthText(Math.round((now - number(o.confirmed_at ?? o.order_time)) / 60000))} ago, nobody took it`,
    call: (o) => ({ title: 'Call the customer', phone: o.customer_phone }),
  },
  refund: {
    title: 'Refund to make', icon: Undo2,
    what: (o) => `Cancelled, ${paid(o)} was paid`,
    call: (o) => ({ title: 'Call the customer', phone: o.customer_phone }),
  },
};
