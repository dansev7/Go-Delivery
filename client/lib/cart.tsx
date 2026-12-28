// What the customer is about to order. One restaurant at a time.
import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import { Alert } from 'react-native';
import type { Dish, OrderLine, Restaurant } from './api';

export type Line = { key: string; dish: Dish; choices: string[]; note: string; quantity: number };
export type Place = Pick<Restaurant, 'restaurant_id' | 'name' | 'average_delivery_time' | 'opening_hours' | 'paused'>;
type NewLine = Omit<Line, 'key'>;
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

const keyOf = ({ dish, choices, note }: NewLine) => [dish.menu_item_id, ...[...choices].sort(), note.trim()].join('|');
/** One portion with its options. The server has the last word on the price. */
export const priceOf = (dish: Dish, choices: string[]) =>
  Number(dish.price) + dish.options.flatMap((g) => g.choices).filter((c) => choices.includes(c.id)).reduce((sum, c) => sum + c.price, 0);
export const choiceNames = (dish: Dish, choices: string[]) =>
  dish.options.flatMap((g) => g.choices).filter((c) => choices.includes(c.id)).map((c) => c.name).join(', ');
export const toOrderLines = (lines: Line[]): OrderLine[] =>
  lines.map((l) => ({ menu_item_id: l.dish.menu_item_id, quantity: l.quantity, choices: l.choices, ...(l.note.trim() && { note: l.note.trim() }) }));

const merge = (lines: Line[], next: NewLine) => {
  const key = keyOf(next);
  return lines.some((l) => l.key === key)
    ? lines.map((l) => (l.key === key ? { ...l, dish: next.dish, quantity: Math.min(99, l.quantity + next.quantity) } : l))
    : [...lines, { ...next, key }];
};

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
      count: lines.reduce((sum, l) => sum + l.quantity, 0),
      total: lines.reduce((sum, l) => sum + l.quantity * priceOf(l.dish, l.choices), 0),
      quantityOf: (dishId) => lines.filter((l) => l.dish.menu_item_id === dishId).reduce((sum, l) => sum + l.quantity, 0),
      add: (nextPlace, line) => {
        const apply = (current: Line[]) => { setPlace(nextPlace); setLines(merge(current, line)); };
        if (!lines.length || place?.restaurant_id === nextPlace.restaurant_id) return apply(lines);
        askToEmpty(() => apply([]));
      },
      setQuantity: (key, quantity) => setLines(lines.map((l) => (l.key === key ? { ...l, quantity } : l)).filter((l) => l.quantity > 0)),
      replace: (nextPlace, next, done) => {
        const apply = () => { setPlace(nextPlace); setLines(next.reduce(merge, [])); done(); };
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
