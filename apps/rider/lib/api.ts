import { createAccount } from '@shared/account';
import { createApi } from '@shared/api';

export const TOKEN_KEY = 'token';
const api = createApi(TOKEN_KEY);
export const account = createAccount(api);

export type Delivery = {
  order_id: number; order_status: 'confirmed' | 'preparing' | 'ready' | 'on_the_way' | 'delivered'; delivery_address: string; delivery_fee: string;
  payment_method: 'chapa' | 'cash'; /** What the customer hands over at the door, for a cash order */ cash_to_collect: string | null; ready_at: string | null;
  promised_at: string | null; picked_up_at: string | null; delivered_at: string;
  restaurant_name: string; restaurant_location: string; restaurant_phone: string | null; restaurant_image: string | null;
  latitude: number | null; longitude: number | null; item_count: number; item_summary: string | null; customer_name: string;
};
/** The customer's phone number comes only with orders this rider has accepted */
export type MyDelivery = Delivery & { phone_number: string | null; note: string | null; customer_latitude: number | null; customer_longitude: number | null };
export type Earnings = {
  today_earnings: string; week_earnings: string; month_earnings: string; all_time_earnings: string;
  /** Cash from customers that still has to go to the office */ cash_held: string;
  today_deliveries: number; all_time_deliveries: number; days: { date: string; deliveries: number; earnings: string }[];
};
export type Rider = { rider_id: number; status: 'available' | 'busy' | 'offline'; vehicle_type: string | null; location: string | null };
export type Pin = { restaurant_id: number; title: string; location: string; latitude: number; longitude: number };

const get = async <R>(url: string) => (await api.get<R>(url)).data;

/** Near, urgent and ready food first; the most urgent when the position is unknown */
export const getAvailable = (from?: { latitude: number; longitude: number } | null) => get<(Delivery & { distance_km: number | null })[]>(`/riders/available-orders${from ? `?lat=${from.latitude}&lng=${from.longitude}` : ''}`);
/** Passes on a delivery: this rider does not see it again, others do */
export const skip = (orderId: number) => api.put(`/riders/skip/${orderId}`);
export type Stats = { delivered: number; on_time: number; ride_minutes: number | null; average_fee: string; days: number; busy_hours: number[] };
export const getStats = () => get<Stats>('/riders/stats');
export const getAccepted = () => get<MyDelivery[]>('/riders/accepted-orders');
export const DELIVERY_PAGE = 50;
export const getDelivered = (page = 1) => get<MyDelivery[]>(`/riders/delivered-orders?page=${page}`);
export const accept = (orderId: number) => api.put(`/riders/accept-order/${orderId}`);
/** Gives the delivery back to the other riders, before it is picked up */
export const release = (orderId: number) => api.put(`/riders/release/${orderId}`);
export const markPickedUp = (orderId: number) => api.put(`/riders/picked-up/${orderId}`);
export const sendPosition = ({ latitude, longitude }: { latitude: number; longitude: number }) => api.put('/riders/position', { latitude, longitude });
export const markDelivered = (orderId: number) => api.put(`/riders/mark-delivered/${orderId}`);
export const getEarnings = (riderId: number) => get<Earnings>(`/earnings/${riderId}`);
export const getRider = async (riderId: number) => (await get<{ data: Rider }>(`/riders/${riderId}`)).data;
export const setDuty = (riderId: number, on: boolean) => api.put(`/riders/status/${riderId}`, { status: on ? 'available' : 'offline' });
export const getPins = () => get<Pin[]>('/branches');
