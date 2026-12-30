// The rules of an order that is being put together, the same on the phone and on the website
export type OptionGroup = { id: string; name: string; required: boolean; max: number; choices: { id: string; name: string; price: number; available: boolean }[] };
export type CartDish = { menu_item_id: number; name: string; price: string; options: OptionGroup[] };
export type Line<D extends CartDish = CartDish> = { key: string; dish: D; choices: string[]; note: string; quantity: number };
export type NewLine<D extends CartDish = CartDish> = Omit<Line<D>, 'key'>;
export type OrderLine = { menu_item_id: number; quantity: number; choices: string[]; note?: string };

const MOST = 99;
const keyOf = ({ dish, choices, note }: NewLine) => [dish.menu_item_id, ...[...choices].sort(), note.trim()].join('|');
const picked = (dish: CartDish, choices: string[]) => dish.options.flatMap((g) => g.choices).filter((c) => choices.includes(c.id));

/** One portion with its options. The server has the last word on the price. */
export const priceOf = (dish: CartDish, choices: string[]) => Number(dish.price) + picked(dish, choices).reduce((sum, c) => sum + c.price, 0);
export const choiceNames = (dish: CartDish, choices: string[]) => picked(dish, choices).map((c) => c.name).join(', ');
export const missingGroups = (dish: CartDish, choices: string[]) => dish.options.filter((g) => g.required && !g.choices.some((c) => choices.includes(c.id)));

/** The same dish with the same options and note becomes one line */
export const mergeLine = <D extends CartDish>(lines: Line<D>[], next: NewLine<D>): Line<D>[] => {
  const key = keyOf(next);
  return lines.some((l) => l.key === key)
    ? lines.map((l) => (l.key === key ? { ...l, dish: next.dish, quantity: Math.min(MOST, l.quantity + next.quantity) } : l))
    : [...lines, { ...next, key }];
};
export const countOf = (lines: Line[]) => lines.reduce((sum, l) => sum + l.quantity, 0);
export const totalOf = (lines: Line[]) => lines.reduce((sum, l) => sum + l.quantity * priceOf(l.dish, l.choices), 0);
export const toOrderLines = (lines: Line[]): OrderLine[] =>
  lines.map((l) => ({ menu_item_id: l.dish.menu_item_id, quantity: l.quantity, choices: l.choices, ...(l.note.trim() && { note: l.note.trim() }) }));

/** Presses a choice of a group: one of them, or several up to its limit */
export const pressChoice = (group: OptionGroup, chosen: string[], id: string) => {
  const mine = group.choices.filter((c) => chosen.includes(c.id)).map((c) => c.id);
  const others = chosen.filter((c) => !mine.includes(c));
  if (mine.includes(id)) return group.max === 1 && group.required ? chosen : [...others, ...mine.filter((c) => c !== id)];
  if (group.max === 1) return [...others, id];
  return mine.length < group.max ? [...chosen, id] : chosen;
};
/** Names one attempt to order, so sending it again after a lost answer makes no second order */
export const newRequest = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
