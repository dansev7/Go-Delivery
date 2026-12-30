// What the visitor is about to order. It survives closing the page, and waits while they sign in.
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Button, Dialog } from '@shared/ui';
import { countOf, mergeLine, totalOf, type Line, type NewLine } from '../../../../packages/mobile/cartLines';
import type { Dish, Place } from './data';

export type CartPlace = Pick<Place, 'restaurant_id' | 'name' | 'average_delivery_time' | 'opening_hours' | 'paused'>;
type Saved = { place: CartPlace | null; lines: Line<Dish>[] };
type Cart = Saved & {
  count: number; total: number; quantityOf: (dishId: number) => number;
  add: (place: CartPlace, lines: NewLine<Dish>[], done?: () => void) => void; setQuantity: (key: string, quantity: number) => void; clear: () => void;
};
const Context = createContext<Cart | null>(null);
export const useCart = () => useContext(Context)!;

/** Without the menu and reviews a page may have passed along */
const brief = ({ restaurant_id, name, average_delivery_time, opening_hours, paused }: CartPlace): CartPlace => ({ restaurant_id, name, average_delivery_time, opening_hours, paused });

const KEY = 'cart';
const EMPTY: Saved = { place: null, lines: [] };
const read = (): Saved => {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? '') as Saved;
    return saved.place && Array.isArray(saved.lines) && saved.lines.every((l) => l.dish && Array.isArray(l.dish.options)) ? saved : EMPTY;
  } catch { return EMPTY; }
};

export function CartProvider({ children }: { children: ReactNode }) {
  const [cart, setCart] = useState(read);
  const [instead, setInstead] = useState<(() => void) | null>(null);
  useEffect(() => { localStorage.setItem(KEY, JSON.stringify(cart)); }, [cart]);

  const value = useMemo<Cart>(() => ({
    ...cart, count: countOf(cart.lines), total: totalOf(cart.lines),
    quantityOf: (id) => cart.lines.filter((l) => l.dish.menu_item_id === id).reduce((sum, l) => sum + l.quantity, 0),
    add: (place, next, done) => {
      const apply = (lines: Line<Dish>[]) => { setCart({ place: brief(place), lines: next.reduce(mergeLine<Dish>, lines) }); done?.(); };
      if (!cart.lines.length || cart.place?.restaurant_id === place.restaurant_id) return apply(cart.lines);
      setInstead(() => () => apply([])); // one restaurant at a time
    },
    setQuantity: (key, quantity) => setCart((c) => { const lines = c.lines.map((l) => (l.key === key ? { ...l, quantity } : l)).filter((l) => l.quantity > 0); return { place: lines.length ? c.place : null, lines }; }),
    // Written at once: the browser may leave for the payment page before React gets to it
    clear: () => { localStorage.setItem(KEY, JSON.stringify(EMPTY)); setCart(EMPTY); },
  }), [cart]);
  return (
    <Context.Provider value={value}>
      {children}
      {instead && (
        <Dialog title="Start a new order?" onClose={() => setInstead(null)}>
          <p>Your order from {cart.place?.name} will be emptied. You can order from one restaurant at a time.</p>
          <div className="actions"><Button onClick={() => { instead(); setInstead(null); }}>Start a new order</Button><Button kind="line" onClick={() => setInstead(null)}>Keep {cart.place?.name}</Button></div>
        </Dialog>
      )}
    </Context.Provider>
  );
}
