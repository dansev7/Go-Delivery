import { api, get } from '@shared/api';
import type { ForecastDay, Point, Source } from '@shared/insights';
import type { Order as SharedOrder, OrderStatus } from '@shared/orders';

export type Restaurant = {
  restaurant_id: number; name: string; location: string | null; phone_number: string | null; image: string | null; logo: string | null;
  opening_hours: unknown; average_delivery_time: number | null; category: string | null; rating: string | null; rating_count: number;
  latitude: number | null; longitude: number | null; paused: boolean; paused_until: string | null;
};
export type Order = SharedOrder & { item_count: number; item_summary: string | null };
export type OptionGroup = { id?: string; name: string; required: boolean; max: number; choices: { id?: string; name: string; price: number; available: boolean }[] };
export type Dish = { options: OptionGroup[]; menu_item_id: number; name: string; price: string; description: string | null; image: string | null; category: string | null; availability_status: boolean | null; sold: number };
type Totals = { orders: number; revenue: string; commission: string; cancelled: number; delivery_minutes: number | null };
export type Sales = Totals & { before: Totals; days: { date: string; orders: number; revenue: string }[]; dishes: { name: string; sold: number }[] };
export type Review = { review_id: number; rating: number; review_text: string | null; created_at: string; customer_name: string; customer_picture: string | null; food_name: string | null };

export const getRestaurant = async () => (await get<Restaurant[]>('/restaurants'))[0] ?? null;
export const saveRestaurant = async (managerId: number, details: Partial<Restaurant>, isNew: boolean) =>
  (await (isNew ? api.post<Restaurant>('/restaurants', details) : api.put<Restaurant>(`/restaurants/${managerId}`, details))).data;
export const getCategories = () => get<{ category_id: number; name: string }[]>('/categories');

export const getActive = (restaurantId: number) => get<Order[]>(`/orders/restaurant/${restaurantId}?active=true`);
export const getOrders = (restaurantId: number, before?: number) => get<Order[]>(`/orders/restaurant/${restaurantId}${before ? `?before=${before}` : ''}`);
export const setStatus = (orderId: number, order_status: OrderStatus, reason?: string) => api.put(`/orders/${orderId}/status`, { order_status, reason });
/** No new orders for so many minutes; 0 opens again */
export const pause = (minutes: number) => api.put('/restaurants/pause', { minutes });
export const deleteOrder = (orderId: number) => api.delete(`/orders/${orderId}`);

export const getMenu = (restaurantId: number) => get<Dish[]>(`/menu-items/restaurants/${restaurantId}`);
export const saveDish = (restaurantId: number, dish: Partial<Dish>) =>
  (dish.menu_item_id ? api.put(`/menu-items/${dish.menu_item_id}`, dish) : api.post(`/menu-items/${restaurantId}`, dish));
export const deleteDish = (id: number) => api.delete(`/menu-items/${id}`);

export const getSales = (days: number) => get<Sales>(`/restaurants/sales?days=${days}`);
export type ReviewFilter = '' | 'high' | 'low';
export const REVIEW_PAGE = 30;
export const getReviews = (restaurantId: number, rating: ReviewFilter, before?: number) =>
  get<Review[]>(`/reviews?restaurant_id=${restaurantId}${rating && `&rating=${rating}`}${before ? `&before=${before}` : ''}`);
export const getReviewSummary = (restaurantId: number) =>
  get<{ stars: { rating: number; count: number }[]; dishes: { name: string; count: number; average: string }[] }>(`/reviews/summary/${restaurantId}`);

export type DishFacts = { menu_item_id: number; name: string; price: string; image: string | null; available: boolean; rating: string; rating_count: number; sold: number; sold_before: number; revenue: string; change: number | null; trend: 'rising' | 'falling' | 'unsold' | 'steady' };
export type Insights = {
  days: number;
  totals: { orders: number; orders_before: number; revenue: string; revenue_before: string; cancelled: number; accept_minutes: number | null; cook_minutes: number | null; customers: number; returning: number; change: number | null };
  dishes: DishFacts[]; busy: { hours: { weekday: number; hour: number; orders: number }[]; busiest_hour: number | null; busiest_day: string | null };
  forecast: { days: ForecastDay[]; weeks: number; off_by_percent: number | null } | null;
  feedback: { reviews: number; average: number | null; themes: { theme: string; good: number; bad: number; good_quote: string | null; bad_quote: string | null }[] };
};
export const getInsights = (days: number) => get<Insights>(`/restaurants/insights?days=${days}`);
export const getSummary = (days: number) => get<{ source: Source; points: Point[] }>(`/restaurants/insights/summary?days=${days}`);
