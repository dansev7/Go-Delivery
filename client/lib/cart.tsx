// What the customer is about to order. One restaurant at a time.
import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import { Alert } from 'react-native';
import type { Dish, Restaurant } from './api';

type Line = { dish: Dish; quantity: number };
type Place = Pick<Restaurant, 'restaurant_id' | 'name' | 'average_delivery_time' | 'opening_hours'>;
type Cart = {
  place: Place | null; lines: Line[]; count: number; total: number;
  quantityOf: (dishId: number) => number;
  set: (place: Place, dish: Dish, quantity: number) => void;
  clear: () => void;
};
const Context = createContext<Cart | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const [place, setPlace] = useState<Place | null>(null);
  const [lines, setLines] = useState<Line[]>([]);

  const value = useMemo<Cart>(() => ({
    place, lines,
    count: lines.reduce((sum, l) => sum + l.quantity, 0),
    total: lines.reduce((sum, l) => sum + l.quantity * Number(l.dish.price), 0),
    quantityOf: (dishId) => lines.find((l) => l.dish.menu_item_id === dishId)?.quantity ?? 0,
    set: (nextPlace, dish, quantity) => {
      const apply = (current: Line[]) => {
        const others = current.some((l) => l.dish.menu_item_id === dish.menu_item_id)
          ? current.map((l) => (l.dish.menu_item_id === dish.menu_item_id ? { dish, quantity } : l))
          : [...current, { dish, quantity }];
        setPlace(nextPlace);
        setLines(others.filter((l) => l.quantity > 0));
      };
      if (!lines.length || place?.restaurant_id === nextPlace.restaurant_id) return apply(lines);
      Alert.alert('Start a new order?', `Your order from ${place?.name} will be emptied. You can order from one restaurant at a time.`, [
        { text: `Keep ${place?.name}`, style: 'cancel' },
        { text: 'Start new order', style: 'destructive', onPress: () => apply([]) },
      ]);
    },
    clear: () => { setPlace(null); setLines([]); },
  }), [place, lines]);

  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export const useCart = () => {
  const cart = useContext(Context);
  if (!cart) throw new Error('useCart needs a CartProvider');
  return cart;
};
