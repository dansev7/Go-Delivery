import { api, get } from '@shared/api';
import type { Answer } from '@shared/Assistant';
import type { CartDish, OrderLine } from '../../../../packages/mobile/cartLines';

export type Place = {
  restaurant_id: number; name: string; location: string | null; phone_number: string | null; image: string | null; logo: string | null; opening_hours: unknown;
  average_delivery_time: number | null; category: string | null; rating: string; rating_count: number; latitude: number | null; longitude: number | null; paused: boolean;
};
export type Dish = CartDish & { restaurant_id: number; description: string | null; image: string | null; category: string | null; rating: string; rating_count: number };
export type FoundDish = Dish & { restaurant_name: string; average_delivery_time: number | null; open: boolean; sold: number; distance_km: number | null; reason?: string };
export type PlaceReview = { review_id: number; rating: number; review_text: string; created_at: string; customer_name: string; food_name: string | null };
export type Found = { dishes: FoundDish[]; total: number; exact: boolean; wants: { foreign_money: boolean; max_price: number | null; min_price: number | null; tastes: string[]; words: string[]; open: boolean; fast: boolean } };

export const getPlaces = () => get<Place[]>('/public/restaurants');
export const getCategories = () => get<{ category_id: number; name: string; image: string | null }[]>('/public/categories');
export const getPlace = (id: number) => get<Place & { menu: Dish[]; reviews: PlaceReview[] }>(`/public/restaurants/${id}`);
export const getPopular = () => get<FoundDish[]>('/public/popular');
export const search = (q: string) => get<Found>(`/public/search?${new URLSearchParams({ q })}`);
export type Application = { kind: 'restaurant' | 'rider'; name: string; email: string; phone_number: string; business?: string; location?: string; vehicle?: string; message?: string };
export const apply = (a: Application) => api.post('/public/applications', a);

export type FoodAnswer = Answer & { dishes: FoundDish[] };
export const getSuggestions = () => get<{ personal: boolean; dishes: FoundDish[] }>('/customers/suggestions');
export type Habits = {
  orders: number; spent: string; average: string; saved: string; this_month: string; last_month: string; usual_hour: number | null;
  months: { month: string; spent: string; orders: number }[]; restaurants: { restaurant_id: number; name: string; image: string | null; orders: number; spent: string }[]; kinds: { name: string; portions: number }[];
};
export const getHabits = () => get<Habits>('/customers/insights');

export type Address = { address_id: number; label: string; address: string; note: string | null; latitude: number | null; longitude: number | null };
export const getAddresses = () => get<Address[]>('/customers/addresses');
export const saveAddress = async ({ address_id, ...a }: Omit<Address, 'address_id'> & { address_id?: number }) =>
  (await (address_id ? api.put<Address>(`/customers/addresses/${address_id}`, a) : api.post<Address>('/customers/addresses', a))).data;
export const deleteAddress = (id: number) => api.delete(`/customers/addresses/${id}`);
export const getFavorites = () => get<number[]>('/customers/favorites');
export const setFavorite = (id: number, on: boolean) => (on ? api.put : api.delete)(`/customers/favorites/${id}`);

export type OrderStatus = 'pending' | 'confirmed' | 'preparing' | 'ready' | 'on_the_way' | 'delivered' | 'cancelled';
export type Order = {
  order_id: number; restaurant_id: number; restaurant_name: string; restaurant_image: string | null; restaurant_phone: string | null; order_status: OrderStatus; payment_status: 'pending' | 'paid' | 'failed' | 'refunded'; payment_method: 'chapa' | 'cash'; placed: boolean;
  total_price: string; food_price: string; discount: string; customer_fee: string; promo_code: string | null; delivery_address: string; note: string | null; order_time: string; promised_at: string | null; paid_at: string | null; confirmed_at: string | null; ready_at: string | null; picked_up_at: string | null;
  delivery_time: string | null; cancelled_by: string | null; cancel_reason: string | null; item_count: number; item_summary: string | null;
};
export type OrderDetails = Order & { rider_name: string | null; rider_phone: string | null; rider_vehicle: string | null; arrives_in: number | null };
export type OrderItem = { menu_item_id: number; name: string; quantity: number; price: string; image: string | null; options: { group: string; name: string; price: number }[]; note: string | null };
export const getOrders = () => get<Order[]>('/orders/customer/orders');
export const getOrder = (id: number) => get<OrderDetails>(`/orders/${id}`);
export const getOrderItems = (id: number) => get<OrderItem[]>(`/order-items/${id}`);
export const cancelOrder = (id: number) => api.put(`/orders/${id}/cancel`);

export type Quote = { food_price: string; discount: string; customer_fee: string; total_price: string; promo_error: string | null; cash: boolean };
export const getQuote = async (placeId: number, items: OrderLine[], promoCode?: string) => (await api.post<Quote>(`/orders/${placeId}/quote`, { items, promoCode })).data;
export const placeOrder = async (placeId: number, order: {
  items: OrderLine[]; requestId: string; deliveryAddress: string; addressId: number; note: string | null; latitude: number | null; longitude: number | null; promoCode?: string; paymentMethod: 'chapa' | 'cash'; total: string;
}) => (await api.post<{ order_id: number; payment_method: 'chapa' | 'cash' }>(`/orders/${placeId}`, order)).data;
/** Chapa's page, or nothing when the order is paid already */
export const startPayment = async (id: number) => (await api.post<{ checkout_url?: string; paymentStatus: string }>('/chapa/initiate-payment', { order_id: id, from: 'web' })).data;
export const checkPayment = async (id: number) => (await get<{ payment_status: string }>(`/chapa/verify-payment/${id}`)).payment_status === 'paid';

export const TOPICS = [['late', 'It came late'], ['missing', 'Something is missing'], ['quality', 'The food is not good'], ['rider', 'About the rider'], ['payment', 'About the payment'], ['other', 'Something else']] as const;
export type Complaint = { complaint_id: number; order_id: number; topic: string; message: string; status: 'open' | 'solved'; answer: string | null; created_at: string; restaurant_name: string };
export const getComplaints = () => get<Complaint[]>('/customers/complaints');
export const complain = (order_id: number, topic: string, message: string) => api.post('/customers/complaints', { order_id, topic, message });
export const rate = (menu_item_id: number, restaurant_id: number, rating: number, review_text: string) => api.post('/reviews', { menu_item_id, restaurant_id, rating, review_text });

export const needsPayment = (o: Order) => o.order_status === 'pending' && !o.placed;
export const isActive = (o: Order) => o.placed && !['delivered', 'cancelled'].includes(o.order_status);
