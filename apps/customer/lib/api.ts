import type { OptionGroup, OrderLine } from '@shared/cartLines';
import { createAccount } from '@shared/account';
import { createApi } from '@shared/api';

export const TOKEN_KEY = 'userToken';
const api = createApi(TOKEN_KEY);
export const account = createAccount(api);

export type Restaurant = {
  restaurant_id: number; name: string; location: string; phone_number: string | null; image: string | null; logo: string | null;
  opening_hours: unknown; average_delivery_time: number | null; category: string | null; rating: string; rating_count: number;
  /** Takes no new orders for a while */ paused: boolean;
};
export type Category = { category_id: number; name: string; image: string | null };
export type Dish = {
  menu_item_id: number; restaurant_id: number; name: string; price: string; description: string | null; image: string | null;
  category: string | null; rating: string; rating_count: number; options: OptionGroup[];
};
export type OrderStatus = 'pending' | 'confirmed' | 'preparing' | 'ready' | 'on_the_way' | 'delivered' | 'cancelled';
export type Order = {
  order_id: number; restaurant_id: number; total_price: string; order_status: OrderStatus;
  payment_status: 'pending' | 'paid' | 'failed' | 'refunded'; delivery_address: string; order_time: string;
  paid_at: string | null; promised_at: string | null; confirmed_at: string | null; picked_up_at: string | null; delivery_time: string | null;
  restaurant_name: string; restaurant_image: string | null; restaurant_location: string; restaurant_phone: string | null;
  item_count: number; item_summary: string | null;
  food_price: string; discount: string; customer_fee: string; promo_code: string | null; payment_method: 'chapa' | 'cash';
  /** The restaurant has it: it is paid, or will be paid in cash */ placed: boolean;
  rider_accepted_at: string | null; ready_at: string | null; cancelled_by: 'customer' | 'restaurant' | 'office' | null; cancel_reason: string | null;
  latitude: number | null; longitude: number | null;
};
export type OrderDetails = Order & { rider_name: string | null; rider_phone: string | null; rider_vehicle: string | null; rider_latitude: number | null; rider_longitude: number | null; /** Minutes, from the rider's distance */ arrives_in: number | null };
export type OrderItem = { order_item_id: number; menu_item_id: number; name: string; price: string; quantity: number; image: string | null; options: { group: string; name: string; price: number }[]; note: string | null };
export type Address = { address_id: number; label: string; address: string; note: string | null; latitude: number | null; longitude: number | null };
export type Quote = { food_price: string; discount: string; customer_fee: string; total_price: string; promo_error: string | null; cash: boolean };
export type Review = { review_id: number; rating: number; review_text: string | null; customer_name: string; food_name: string | null; created_at: string };

const get = async <R>(url: string) => (await api.get<R>(url)).data;

export const signUp = (form: { name: string; email: string; phone_number: string; password: string }) => api.post('/users/register', form);

export const getRestaurants = () => get<Restaurant[]>('/restaurants');
/** Only kinds of food that some restaurant offers */
export const categoriesOf = (categories: Category[], restaurants: Restaurant[]) =>
  categories.filter((c) => restaurants.some((r) => r.category === c.name));
export const getCategories = () => get<Category[]>('/categories');
export const getMenu = (restaurantId: number) => get<Dish[]>(`/menu-items/restaurant/${restaurantId}`);
export const getReviews = (restaurantId: number) => get<Review[]>(`/reviews?restaurant_id=${restaurantId}`);
export const sendReview = (review: { menu_item_id: number; rating: number; review_text: string }) => api.post('/reviews', review);

export const getOrders = () => get<Order[]>('/orders/customer/orders');
export const getOrder = (id: number) => get<OrderDetails>(`/orders/${id}`);
export const getOrderItems = (id: number) => get<OrderItem[]>(`/order-items/${id}`);
/** What the order would cost, fees and discount included. The server works it out: the app never sends a price. */
export const getQuote = async (restaurantId: number, items: OrderLine[], promoCode?: string) =>
  (await api.post<Quote>(`/orders/${restaurantId}/quote`, { items, promoCode })).data;
/** `requestId` names this attempt: sent again after a lost answer, it returns the same order instead of a second one */
export const placeOrder = async (restaurantId: number, order: {
  items: OrderLine[]; requestId: string; deliveryAddress: string; addressId: number; note: string | null; latitude: number | null; longitude: number | null;
  promoCode?: string; paymentMethod: 'chapa' | 'cash'; /** What the customer saw; the server refuses another price */ total: string;
}) => (await api.post<Pick<Order, 'order_id' | 'payment_method'>>(`/orders/${restaurantId}`, order)).data;
export const cancelOrder = (id: number) => api.put(`/orders/${id}/cancel`);

export const getAddresses = () => get<Address[]>('/customers/addresses');
export const saveAddress = async ({ address_id, ...address }: Omit<Address, 'address_id'> & { address_id?: number }) =>
  (await (address_id ? api.put<Address>(`/customers/addresses/${address_id}`, address) : api.post<Address>('/customers/addresses', address))).data;
export const deleteAddress = (id: number) => api.delete(`/customers/addresses/${id}`);
export const getFavorites = () => get<number[]>('/customers/favorites');
export const setFavorite = (restaurantId: number, on: boolean) => (on ? api.put : api.delete)(`/customers/favorites/${restaurantId}`);

/** A dish found anywhere, with its restaurant */
export type FoundDish = Dish & { restaurant_name: string; average_delivery_time: number | null; open: boolean; sold: number; distance_km: number | null; reason?: string };
/** Understands plain words, such as "spicy chicken under 300 birr" */
export const searchDishes = (q: string) => get<{ dishes: FoundDish[]; total: number; exact: boolean; wants: { foreign_money: boolean; max_price: number | null; tastes: string[] } }>(`/public/search?q=${encodeURIComponent(q)}`);
export const getSuggestions = () => get<{ personal: boolean; dishes: FoundDish[] }>('/customers/suggestions');
export type FoodAnswer = { source: 'ai' | 'built-in'; reply: string; dishes: FoundDish[]; next: string[] };
export const askFood = async (messages: { role: 'user' | 'assistant'; text: string }[]) => (await api.post<FoodAnswer>('/assistant/food', { messages }, { timeout: 90000 })).data;
export type Habits = {
  orders: number; average: string; saved: string; this_month: string; last_month: string; usual_hour: number | null;
  months: { month: string; spent: string; orders: number }[]; restaurants: { restaurant_id: number; name: string; image: string | null; orders: number }[]; kinds: { name: string; portions: number }[];
};
export const getHabits = () => get<Habits>('/customers/insights');
export type Complaint = { complaint_id: number; order_id: number; message: string; status: 'open' | 'solved'; answer: string | null; created_at: string; restaurant_name: string };
export const getComplaints = () => get<Complaint[]>('/customers/complaints');
export const complain = (order_id: number, topic: string, message: string) => api.post('/customers/complaints', { order_id, topic, message });

export const startPayment = async (orderId: number) =>
  (await api.post<{ checkout_url?: string; paymentStatus: string }>('/chapa/initiate-payment', { order_id: orderId })).data;
export const checkPayment = async (orderId: number) =>
  (await get<{ payment_status: string }>(`/chapa/verify-payment/${orderId}`)).payment_status === 'paid';
