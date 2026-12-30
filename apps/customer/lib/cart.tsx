// What the customer is about to order. One restaurant at a time.
import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import { Alert } from 'react-native';
import { countOf, mergeLine, totalOf, type Line as CartLine, type NewLine as NewCartLine } from '@shared/cartLines';
import type { Dish, Restaurant } from './api';

export type Place = Pick<Restaurant, 'restaurant_id' | 'name' | 'average_delivery_time' | 'opening_hours' | 'paused'>;
export type Line = CartLine<Dish>;
type NewLine = NewCartLine<Dish>;
type Cart = {
  place: Place | null; lines: Line[]; count: number; total: number;
  quantityOf: (dishId: number) => number;
  /** Adds to the order, or to the same dish with the same options that is already in it */
  add: (place: Place, line: NewLine) => void;
  setQuantity: (key: string, quantity: number) => void;
  /** Starts over with these dishes, after asking when something else is in the order */
  replace: (place: Place, lines: NewLine[], done: () => void) => void;
  clear: () => void;
};
const Context = createContext<Cart | null>(null);

export { choiceNames, priceOf, toOrderLines } from '@shared/cartLines';

export function CartProvider({ children }: { children: ReactNode }) {
  const [place, setPlace] = useState<Place | null>(null);
  const [lines, setLines] = useState<Line[]>([]);

  const value = useMemo<Cart>(() => {
    const askToEmpty = (go: () => void) => Alert.alert('Start a new order?', `Your order from ${place?.name} will be emptied. You can order from one restaurant at a time.`, [
      { text: `Keep ${place?.name}`, style: 'cancel' },
      { text: 'Start new order', style: 'destructive', onPress: go },
    ]);
    return {
      place, lines,
      count: countOf(lines),
      total: totalOf(lines),
      quantityOf: (dishId) => lines.filter((l) => l.dish.menu_item_id === dishId).reduce((sum, l) => sum + l.quantity, 0),
      add: (nextPlace, line) => {
        const apply = (current: Line[]) => { setPlace(nextPlace); setLines(mergeLine(current, line)); };
        if (!lines.length || place?.restaurant_id === nextPlace.restaurant_id) return apply(lines);
        askToEmpty(() => apply([]));
      },
      setQuantity: (key, quantity) => setLines(lines.map((l) => (l.key === key ? { ...l, quantity } : l)).filter((l) => l.quantity > 0)),
      replace: (nextPlace, next, done) => {
        const apply = () => { setPlace(nextPlace); setLines(next.reduce<Line[]>(mergeLine, [])); done(); };
        if (lines.length) askToEmpty(apply); else apply();
      },
      clear: () => { setPlace(null); setLines([]); },
    };
  }, [place, lines]);

  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export const useCart = () => {
  const cart = useContext(Context);
  if (!cart) throw new Error('useCart needs a CartProvider');
  return cart;
};
