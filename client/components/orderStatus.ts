import type { Tone } from '@shared/theme';
import type { Order } from '../lib/api';

export const isActive = (o: Order) => !['delivered', 'cancelled'].includes(o.order_status) && o.placed;
export const needsPayment = (o: Order) => o.order_status === 'pending' && !o.placed;

/** How an order is going, in a few words */
export const statusOf = (o: Order): { title: string; kind: Tone } => {
  if (o.order_status === 'cancelled') return { title: 'Cancelled', kind: 'bad' };
  if (o.order_status === 'delivered') return { title: 'Delivered', kind: 'good' };
  if (needsPayment(o)) return { title: 'Not paid', kind: 'soon' };
  if (o.order_status === 'on_the_way') return { title: 'On the way', kind: 'info' };
  if (o.order_status === 'ready') return { title: 'Ready', kind: 'good' };
  if (o.order_status === 'preparing') return { title: 'Cooking', kind: 'cook' };
  if (o.order_status === 'confirmed') return { title: 'Accepted', kind: 'cook' };
  return { title: 'Waiting for the restaurant', kind: 'quiet' };
};
