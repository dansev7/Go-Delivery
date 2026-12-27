// How both dashboards describe an order
import type { Tone } from './ui';
import { dayText, minutesOfDay, partOfDay, timeText } from '../mobile-shared/time';

export type OrderStatus = 'pending' | 'confirmed' | 'preparing' | 'on_the_way' | 'delivered' | 'cancelled';
export type Order = {
  order_id: number; order_status: OrderStatus; payment_status: 'pending' | 'paid' | 'failed' | 'refunded'; total_price: string; delivery_fee: string;
  delivery_address: string; order_time: string; paid_at: string | null; promised_at: string | null; confirmed_at: string | null; picked_up_at: string | null; delivery_time: string | null;
  items: { name: string; quantity: number; price: string }[] | null; customer_name: string; rider_name: string | null; rider_phone: string | null;
};

export const number = (value: string) => new Date(value).getTime();
/** When it was paid and by when it should arrive. Orders from before times were recorded get an estimate. */
export const span = (order: Order, minutes: number | null) => {
  const from = number(order.paid_at ?? order.order_time);
  return { from, to: order.promised_at ? number(order.promised_at) : from + (minutes ?? 40) * 60000 };
};
export const lengthText = (minutes: number) => {
  if (minutes < 90) return `${minutes} min`;
  return minutes < 2880 ? `${Math.round(minutes / 60)} hours` : `${Math.round(minutes / 1440)} days`;
};
export const whenText = (value: string) => `${dayText(value)} ${timeText(value)} ${partOfDay(minutesOfDay(new Date(value)))}`;

export const stateOf = (o: Order): { title: string; tone: Tone } => {
  if (o.payment_status === 'refunded') return { title: 'Refunded', tone: 'quiet' };
  if (o.order_status === 'cancelled') return { title: 'Cancelled', tone: 'bad' };
  if (o.payment_status !== 'paid') return { title: 'Not paid', tone: 'quiet' };
  switch (o.order_status) {
    case 'pending': return { title: 'New', tone: 'soon' };
    case 'confirmed': return { title: 'Accepted', tone: 'soon' };
    case 'preparing': return { title: 'Cooking', tone: 'cook' };
    case 'on_the_way': return { title: `With ${o.rider_name?.split(' ')[0] ?? 'a rider'}`, tone: 'info' };
    default: return { title: 'Delivered', tone: 'good' };
  }
};
/** The server deletes only these: anything paid stays as a record */
export const canDelete = (o: Order) => ['pending', 'failed'].includes(o.payment_status) && ['pending', 'cancelled'].includes(o.order_status);
export const canCancel = (o: Order) => ['pending', 'confirmed', 'preparing'].includes(o.order_status);

/** The steps an order has been through, with their times */
export const stepsOf = (o: Order) => ([['Ordered', o.order_time], ['Paid', o.paid_at], ['Accepted', o.confirmed_at], ['Picked up', o.picked_up_at], ['Delivered', o.delivery_time],
  ['Promised', o.delivery_time || o.order_status === 'cancelled' ? null : o.promised_at]] as [string, string | null][])
  .flatMap(([title, at]) => (at ? [{ title, at: timeText(at) }] : []));

/** 27 Dec, or Sunday 27 December, for a date such as 2026-12-27 */
export const dayName = (date: string, long = false) =>
  new Date(`${date}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: long ? 'long' : 'short', weekday: long ? 'long' : undefined, timeZone: 'UTC' });
