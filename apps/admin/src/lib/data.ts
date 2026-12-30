import type { Point, Source } from '@shared/insights';
import { api, get } from '@shared/api';
import type { Point, Source } from '@shared/insights';
import type { Order as SharedOrder, OrderStatus } from '@shared/orders';

export type Problem = 'refund' | 'not_accepted' | 'no_rider' | 'late';
export type Order = SharedOrder & { problem: Problem | null; payment_ref: string | null; refund_ref: string | null; refund_status: 'sending' | 'initiated' | 'processing' | 'reversed' | 'refunded' | null; latitude: number | null; longitude: number | null; restaurant_name: string; restaurant_phone: string | null; customer_phone: string | null };
export type OrderFilter = 'problem' | 'active' | 'all' | 'delivered' | 'cancelled' | 'unpaid';
type Totals = { orders: number; revenue: string; fees: string; /** What stays: commission and delivery fees less discounts and rider pay */ result: string; cancelled: number; delivery_minutes: number | null };
export type Overview = Totals & {
  before: Totals; days: { date: string; orders: number; revenue: string }[]; problems: number; customers: number; new_customers: number;
  riders: { delivering: number; free: number; off_duty: number };
  restaurants: { restaurant_id: number; name: string; location: string | null; image: string | null; rating: string | null; rating_count: number; orders: number; revenue: string; accept_minutes: number | null; delivery_minutes: number | null }[];
};
export type Restaurant = { restaurant_id: number; manager_id: number; name: string; location: string | null; phone_number: string | null; image: string | null; logo: string | null; opening_hours: unknown; category: string | null; average_delivery_time: number | null; rating: string | null; rating_count: number; latitude: number | null };
export type Rider = {
  rider_id: number; rider_name: string; rider_phone: string | null; rider_email: string; rider_picture: string | null; status: 'available' | 'busy' | 'offline';
  vehicle_type: string | null; location: string | null; delivered: number; delivering: { order_id: number; order_status: OrderStatus; address: string; promised_at: string | null }[] | null;
};
export type Category = { category_id: number; name: string; image: string | null };
export type Role = 'customer' | 'restaurant_manager' | 'rider' | 'admin';
export type Person = { user_id: number; name: string; email: string; role: Role; phone_number: string | null; address: string | null; profile_picture: string | null; order_count: number; created_at: string };

const params = (values: Record<string, string | number | undefined>) =>
  new URLSearchParams(Object.entries(values).filter(([, v]) => v !== undefined && v !== '').map(([k, v]) => [k, String(v)])).toString();

export const getOverview = (days: number) => get<Overview>(`/admin/overview?days=${days}`);
export const getOrders = (filter: OrderFilter, search = '', before?: number) => get<Order[]>(`/admin/orders?${params({ state: filter, search, before })}`);
export const setStatus = (orderId: number, order_status: OrderStatus, reason?: string) => api.put(`/orders/${orderId}/status`, { order_status, reason });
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

export type Money = {
  online: string; cash: string; refunded: string; to_refund: string; for_restaurants: string; for_riders: string; commission: string; customer_fees: string; discounts: string;
  restaurants: { restaurant_id: number; name: string; phone_number: string | null; orders: number; food: string; commission: string; payout: string }[];
  riders: { rider_id: number; name: string; phone_number: string | null; deliveries: number; earned: string; cash_held: string }[];
  /** Second payments for one order that have to go back */
  paid_twice: { reference: string; order_id: number; amount: string; refund_status: string | null; customer_name: string; customer_phone: string | null }[];
};
export const getMoney = (days: number) => get<Money>(`/admin/money?days=${days}`);
/** `amount` is what was counted; the server records nothing when it does not match */
export const receiveCash = (riderId: number, amount: number) => api.post(`/admin/riders/${riderId}/cash-received`, { amount });

export const refundPayment = (reference: string) => api.post(`/admin/payments/${reference}/refund`);

export type Promo = {
  code: string; percent: number | null; amount: string | null; max_discount: string | null; min_order: string; starts_at: string | null; ends_at: string | null;
  max_uses: number | null; per_customer: number; active: boolean; ended: boolean; uses: number; given: string;
};
export type PromoForm = { code: string; percent: string | null; amount: string | null; max_discount: string; min_order: string; ends_at: string | null; starts_at: string | null; max_uses: string; per_customer: string; active: boolean };
export const getPromos = () => get<Promo[]>('/admin/promos');
export const savePromo = (promo: PromoForm, isNew: boolean) => (isNew ? api.post('/admin/promos', promo) : api.put(`/admin/promos/${promo.code}`, promo));

export type Review = { review_id: number; rating: number; review_text: string | null; created_at: string; customer_name: string; customer_picture: string | null; food_name: string | null; restaurant_name: string | null };
export type ReviewFilter = '' | 'high' | 'low';
export const REVIEW_PAGE = 30;
export const getReviews = (rating: ReviewFilter, before?: number) => get<Review[]>(`/admin/reviews?${params({ rating, before })}`);
export const deleteReview = (id: number) => api.delete(`/reviews/${id}`);

export type Settings = { customer_fee: number; rider_fee: number; commission_percent: number; min_order: number; cash_enabled: boolean; cash_limit: number };
export const getSettings = () => get<Settings>('/admin/settings');
export const saveSettings = (settings: Settings) => api.put('/admin/settings', settings);

export type OfficeInsights = {
  days: number; odd_days: { date: string; what: string; value: number; usual: number; text: string }[];
  steps: { key: string; name: string; minutes: number; aim: number }[]; slowest: string | null; late: number; delivered: number;
  cancellations: { total: number; by: { name: string; orders: number }[]; reasons: { name: string; orders: number }[] };
  needs_attention: { name: string; orders: number; cancelled: number; late: number; delivered: number; accept_minutes: number | null }[];
  riders: { name: string; delivered: number; late: number; ride_minutes: number | null }[];
};
export const getInsights = (days: number) => get<OfficeInsights>(`/admin/insights?days=${days}`);
export const getSummary = (days: number) => get<{ source: Source; points: Point[] }>(`/admin/insights/summary?days=${days}`);
export type AiUsage = { on: boolean; model: string; daily_tokens: number; questions_today: number; tokens_today: number; input_30_days: number; output_30_days: number };
export const getAiUsage = () => get<AiUsage>('/admin/ai-usage');

export type Complaint = {
  complaint_id: number; order_id: number; topic: 'late' | 'missing' | 'quality' | 'rider' | 'payment' | 'other'; message: string; status: 'open' | 'solved'; answer: string | null; created_at: string; solved_at: string | null;
  customer_name: string; customer_phone: string | null; restaurant_name: string; restaurant_phone: string | null; rider_name: string | null; total_price: string; order_status: OrderStatus; payment_status: string; promised_at: string | null; delivery_time: string | null;
};
export const PAGE = 30;
export const getComplaints = (status: Complaint['status'], before?: number) => get<Complaint[]>(`/admin/complaints?${params({ status, before })}`);
export const solveComplaint = (id: number, answer: string) => api.post(`/admin/complaints/${id}/solve`, { answer });

export type Application = {
  application_id: number; kind: 'restaurant' | 'rider'; name: string; email: string; phone_number: string; business: string | null; location: string | null; vehicle: string | null; message: string | null;
  status: 'new' | 'approved' | 'declined'; note: string | null; decided_at: string | null; created_at: string; has_account: boolean;
};
export const getApplications = (status: Application['status'], before?: number) => get<Application[]>(`/admin/applications?${params({ status, before })}`);
export const approveApplication = async (id: number, note: string) => (await api.post<{ email: string; password: string }>(`/admin/applications/${id}/approve`, { note })).data;
export const declineApplication = (id: number, note: string) => api.post(`/admin/applications/${id}/decline`, { note });
/** What waits for somebody at the office */
export const getWaiting = () => get<{ complaints: number; applications: number }>('/admin/waiting');
