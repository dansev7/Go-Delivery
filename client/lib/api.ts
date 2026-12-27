import { createApi } from '@shared/api';

export const TOKEN_KEY = 'userToken';
const api = createApi(TOKEN_KEY);

export type User = { user_id: number; name: string; email: string; phone_number: string | null; address: string | null };
export type Restaurant = {
  restaurant_id: number; name: string; location: string; phone_number: string | null; image: string | null; logo: string | null;
  opening_hours: unknown; average_delivery_time: number | null; category: string | null; rating: string; rating_count: number;
};
export type Category = { category_id: number; name: string; image: string | null };
export type Dish = {
  menu_item_id: number; restaurant_id: number; name: string; price: string; description: string | null; image: string | null;
  category: string | null; rating: string; rating_count: number;
};
export type OrderStatus = 'pending' | 'confirmed' | 'preparing' | 'on_the_way' | 'delivered' | 'cancelled';
export type Order = {
  order_id: number; restaurant_id: number; total_price: string; order_status: OrderStatus;
  payment_status: 'pending' | 'paid' | 'failed' | 'refunded'; delivery_address: string; order_time: string;
  paid_at: string | null; promised_at: string | null; confirmed_at: string | null; picked_up_at: string | null; delivery_time: string | null;
  restaurant_name: string; restaurant_image: string | null; restaurant_location: string; restaurant_phone: string | null;
  item_count: number; item_summary: string | null;
};
export type OrderDetails = Order & { rider_name: string | null; rider_phone: string | null; rider_vehicle: string | null };
export type OrderItem = { order_item_id: number; menu_item_id: number; name: string; price: string; quantity: number; image: string | null };
export type Review = { review_id: number; rating: number; review_text: string | null; customer_name: string; food_name: string | null; created_at: string };

const get = async <R>(url: string) => (await api.get<R>(url)).data;

export const signIn = async (email: string, password: string) =>
  (await api.post<{ token: string; user: User }>('/users/login', { email: email.trim(), password })).data;
export const signUp = (form: { name: string; email: string; phone_number: string; password: string }) => api.post('/users/register', form);
export const getProfile = async () => (await get<{ data: { user: User } }>('/users/profile')).data.user;
export const saveProfile = (user: User) =>
  api.put(`/users/update/${user.user_id}`, { name: user.name.trim(), phone_number: user.phone_number, address: user.address });
export const changePassword = (userId: number, previousPassword: string, newPassword: string) =>
  api.post(`/users/${userId}/change-password`, { previousPassword, newPassword });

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
/** The server works out the price: the app only says what is wanted and where to bring it */
export const placeOrder = async (restaurantId: number, items: { menu_item_id: number; quantity: number }[], deliveryAddress: string) =>
  (await api.post<{ order_id: number }>(`/orders/${restaurantId}`, { items, deliveryAddress })).data.order_id;
export const startPayment = async (orderId: number) =>
  (await api.post<{ checkout_url?: string; paymentStatus: string }>('/chapa/initiate-payment', { order_id: orderId })).data;
export const checkPayment = async (orderId: number) =>
  (await get<{ payment_status: string }>(`/chapa/verify-payment/${orderId}`)).payment_status === 'paid';
