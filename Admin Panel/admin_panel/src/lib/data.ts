import { api, get } from '@shared/api';
import type { Order as SharedOrder, OrderStatus } from '@shared/orders';

export type Problem = 'refund' | 'not_accepted' | 'no_rider' | 'late';
export type Order = SharedOrder & { problem: Problem | null; payment_ref: string | null; refund_ref: string | null; refund_status: 'sending' | 'initiated' | 'processing' | 'reversed' | 'refunded' | null; restaurant_name: string; restaurant_phone: string | null; customer_phone: string | null };
export type OrderFilter = 'problem' | 'active' | 'all' | 'delivered' | 'cancelled' | 'unpaid';
type Totals = { orders: number; revenue: string; fees: string; cancelled: number; delivery_minutes: number | null };
export type Overview = Totals & {
  before: Totals; days: { date: string; orders: number; revenue: string }[]; problems: number; customers: number; new_customers: number;
  riders: { delivering: number; free: number; off_duty: number };
  restaurants: { restaurant_id: number; name: string; location: string | null; image: string | null; rating: string | null; rating_count: number; orders: number; revenue: string; accept_minutes: number | null; delivery_minutes: number | null }[];
};
export type Restaurant = { restaurant_id: number; manager_id: number; name: string; location: string | null; phone_number: string | null; image: string | null; logo: string | null; opening_hours: unknown; category: string | null; average_delivery_time: number | null; rating: string | null; rating_count: number; latitude: number | null };
export type Rider = {
  rider_id: number; rider_name: string; rider_phone: string | null; rider_email: string; rider_picture: string | null; status: 'available' | 'busy' | 'offline';
  vehicle_type: string | null; location: string | null; delivered: number; delivering: { order_id: number; address: string; promised_at: string | null }[] | null;
};
export type Category = { category_id: number; name: string; image: string | null };
export type Role = 'customer' | 'restaurant_manager' | 'rider' | 'admin';
export type Person = { user_id: number; name: string; email: string; role: Role; phone_number: string | null; address: string | null; profile_picture: string | null; order_count: number; created_at: string };

const params = (values: Record<string, string | number | undefined>) =>
  new URLSearchParams(Object.entries(values).filter(([, v]) => v !== undefined && v !== '').map(([k, v]) => [k, String(v)])).toString();

export const getOverview = (days: number) => get<Overview>(`/admin/overview?days=${days}`);
export const getOrders = (filter: OrderFilter, search = '', before?: number) => get<Order[]>(`/admin/orders?${params({ state: filter, search, before })}`);
export const setStatus = (orderId: number, order_status: OrderStatus) => api.put(`/orders/${orderId}/status`, { order_status });
/** Sends all the money back through Chapa */
export const refund = (orderId: number) => api.post(`/admin/orders/${orderId}/refund`);
/** Only records it, for money that was returned another way */
export const markRefunded = (orderId: number) => api.put(`/orders/${orderId}/payment-status`, { payment_status: 'refunded' });
export const deleteOrder = (orderId: number) => api.delete(`/orders/${orderId}`);

export const getRestaurants = () => get<Restaurant[]>('/restaurants');
export const saveRestaurant = (id: number, details: Partial<Restaurant>) => api.put(`/restaurants/${id}`, details);
export const closeRestaurant = (id: number) => api.delete(`/restaurants/${id}`);

export const getRiders = () => get<Rider[]>('/riders/all-riders');
export const saveRider = (id: number, details: Pick<Rider, 'vehicle_type' | 'location' | 'status'>) => api.put(`/riders/${id}`, details);
export const deleteRider = (id: number) => api.delete(`/riders/${id}`);

export const getCategories = () => get<Category[]>('/categories');
export const saveCategory = ({ category_id, ...details }: Partial<Category>) => (category_id ? api.put(`/categories/update/${category_id}`, details) : api.post('/categories', details));
export const deleteCategory = (id: number) => api.delete(`/categories/${id}`);

export const PAGE = 50;
export const getPeople = async (role: string, search: string, page: number) =>
  (await get<{ data: { users: Person[]; pagination: { total_items: number } } }>(`/admin/users?${params({ role, search, page, limit: PAGE })}`)).data;
export type Details = { name: string; email: string; password?: string; phone_number: string; address: string; role: Role };
export const createPerson = async (details: Details) => (await api.post<{ data: Person }>('/users/register', details)).data.data;
export const savePerson = (id: number, details: Partial<Details>) => api.put(`/users/update/${id}`, details);
export const deletePerson = (id: number) => api.delete(`/admin/users/${id}`);
