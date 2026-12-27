import { api, get } from '@shared/api';

export type Restaurant = {
  restaurant_id: number; name: string; location: string | null; phone_number: string | null; image: string | null; logo: string | null;
  opening_hours: unknown; average_delivery_time: number | null; category: string | null; rating: string | null; rating_count: number;
  latitude: number | null; longitude: number | null;
};
export type OrderStatus = 'pending' | 'confirmed' | 'preparing' | 'on_the_way' | 'delivered' | 'cancelled';
export type Order = {
  order_id: number; order_status: OrderStatus; payment_status: 'pending' | 'paid' | 'failed' | 'refunded'; total_price: string; delivery_fee: string;
  delivery_address: string; order_time: string; paid_at: string | null; promised_at: string | null; confirmed_at: string | null; picked_up_at: string | null; delivery_time: string | null;
  item_count: number; item_summary: string | null; items: { name: string; quantity: number; price: string }[] | null;
  customer_name: string; rider_name: string | null; rider_phone: string | null;
};
export type Dish = { menu_item_id: number; name: string; price: string; description: string | null; image: string | null; category: string | null; availability_status: boolean | null; sold: number };
type Totals = { orders: number; revenue: string; cancelled: number; delivery_minutes: number | null };
export type Sales = Totals & { before: Totals; days: { date: string; orders: number; revenue: string }[]; dishes: { name: string; sold: number }[] };
export type Review = { review_id: number; rating: number; review_text: string | null; created_at: string; customer_name: string; customer_picture: string | null; food_name: string | null };

export const getRestaurant = async () => (await get<Restaurant[]>('/restaurants'))[0] ?? null;
export const saveRestaurant = async (managerId: number, details: Partial<Restaurant>, isNew: boolean) =>
  (await (isNew ? api.post<Restaurant>('/restaurants', details) : api.put<Restaurant>(`/restaurants/${managerId}`, details))).data;
export const getCategories = () => get<{ category_id: number; name: string }[]>('/categories');

export const getActive = (restaurantId: number) => get<Order[]>(`/orders/restaurant/${restaurantId}?active=true`);
export const getOrders = (restaurantId: number, before?: number) => get<Order[]>(`/orders/restaurant/${restaurantId}${before ? `?before=${before}` : ''}`);
export const setStatus = (orderId: number, order_status: OrderStatus) => api.put(`/orders/${orderId}/status`, { order_status });
export const deleteOrder = (orderId: number) => api.delete(`/orders/${orderId}`);

export const getMenu = (restaurantId: number) => get<Dish[]>(`/menu-items/restaurants/${restaurantId}`);
export const saveDish = (restaurantId: number, dish: Partial<Dish>) =>
  (dish.menu_item_id ? api.put(`/menu-items/${dish.menu_item_id}`, dish) : api.post(`/menu-items/${restaurantId}`, dish));
export const deleteDish = (id: number) => api.delete(`/menu-items/${id}`);

export const getSales = (days: number) => get<Sales>(`/restaurants/sales?days=${days}`);
export const getReviews = (restaurantId: number) => get<Review[]>(`/reviews?restaurant_id=${restaurantId}`);
