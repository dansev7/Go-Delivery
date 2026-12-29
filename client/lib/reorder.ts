import { getMenu, getOrderItems, getRestaurants, type Order } from './api';
import type { Line } from './cart';

/** The same dishes and options as an earlier order, as far as the menu still has them */
export const sameAgain = async (order: Order) => {
  const [items, menu, restaurants] = await Promise.all([getOrderItems(order.order_id), getMenu(order.restaurant_id), getRestaurants()]);
  const place = restaurants.find((r) => r.restaurant_id === order.restaurant_id);
  const lines: Omit<Line, 'key'>[] = [];
  const missing: string[] = [];
  for (const item of items) {
    const dish = place && menu.find((d) => d.menu_item_id === item.menu_item_id);
    const choices = item.options.map((o) => dish?.options.find((g) => g.name === o.group)?.choices.find((c) => c.name === o.name && c.available)?.id);
    const complete = dish?.options.every((g) => !g.required || g.choices.some((c) => choices.includes(c.id)));
    if (dish && complete && choices.every((c) => c !== undefined)) lines.push({ dish, choices: choices as string[], note: item.note ?? '', quantity: item.quantity });
    else missing.push(item.name);
  }
  return { place: place!, lines, missing };
};
