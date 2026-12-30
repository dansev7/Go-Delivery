import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { mergeLine, missingGroups, pressChoice, priceOf, toOrderLines, type CartDish, type Line } from '../../../packages/mobile/cartLines';
import { CartProvider, useCart, type CartPlace } from '../src/lib/cart';
import type { Dish } from '../src/lib/data';

const size = { id: 'size', name: 'Size', required: true, max: 1, choices: [{ id: 'm', name: 'Medium', price: 0, available: true }, { id: 'l', name: 'Large', price: 140, available: true }] };
const extras = { id: 'extras', name: 'Extras', required: false, max: 2, choices: ['a', 'b', 'c'].map((id) => ({ id, name: id, price: 10.5, available: true })) };
const pizza: CartDish = { menu_item_id: 1, name: 'Pizza', price: '420.00', options: [size, extras] };

describe('the rules of a cart', () => {
  it('adds the price of the options', () => {
    expect(priceOf(pizza, [])).toBe(420);
    expect(priceOf(pizza, ['l', 'a', 'b'])).toBe(581);
    expect(priceOf(pizza, ['nonsense'])).toBe(420);
  });
  it('knows what still has to be chosen', () => {
    expect(missingGroups(pizza, ['a']).map((g) => g.name)).toEqual(['Size']);
    expect(missingGroups(pizza, ['m'])).toEqual([]);
  });
  it('replaces a single choice, keeps a required one, and stops at the limit', () => {
    expect(pressChoice(size, ['m', 'a'], 'l')).toEqual(['a', 'l']);
    expect(pressChoice(size, ['l'], 'l')).toEqual(['l']);
    expect(pressChoice(extras, ['a', 'b'], 'c')).toEqual(['a', 'b']);
    expect(pressChoice(extras, ['a', 'b'], 'a')).toEqual(['b']);
  });
  it('joins the same dish only when options and note are the same', () => {
    const one = { dish: pizza, choices: ['l', 'a'], note: '', quantity: 1 };
    let lines: Line[] = mergeLine([], one);
    lines = mergeLine(lines, { ...one, choices: ['a', 'l'], quantity: 2 }); // the order of pressing does not matter
    expect(lines.map((l) => l.quantity)).toEqual([3]);
    lines = mergeLine(lines, { ...one, note: 'No onions' });
    expect(lines).toHaveLength(2);
    expect(toOrderLines(lines)[1]).toEqual({ menu_item_id: 1, quantity: 1, choices: ['l', 'a'], note: 'No onions' });
    expect(JSON.stringify(toOrderLines(lines))).not.toContain('price'); // the server decides what it costs
  });
});

const place = (id: number, name: string): CartPlace => ({ restaurant_id: id, name, average_delivery_time: 30, opening_hours: null, paused: false });
function Shop() {
  const cart = useCart();
  const add = (p: CartPlace, id: number) => cart.add(p, [{ dish: { ...pizza, menu_item_id: id, options: [] } as unknown as Dish, choices: [], note: '', quantity: 1 }]);
  return <><p>{cart.place?.name ?? 'empty'}: {cart.count} for {cart.total}</p><button onClick={() => add({ ...place(1, 'Bella'), menu: ['all of it'] } as CartPlace, 1)}>From Bella</button><button onClick={() => { cart.clear(); document.title = localStorage.getItem('cart')!; }}>Pay</button><button onClick={() => add(place(2, 'Merkato'), 2)}>From Merkato</button></>;
}

describe('the cart of the website', () => {
  it('asks before it starts over with another restaurant', async () => {
    const user = userEvent.setup();
    render(<CartProvider><Shop /></CartProvider>);
    await user.click(screen.getByText('From Bella'));
    await user.click(screen.getByText('From Merkato'));
    expect(screen.getByText('Bella: 1 for 420')).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Keep Bella' }));
    expect(screen.getByText('Bella: 1 for 420')).toBeTruthy();
    await user.click(screen.getByText('From Merkato'));
    await user.click(screen.getByRole('button', { name: 'Start a new order' }));
    expect(screen.getByText('Merkato: 1 for 420')).toBeTruthy();
  });
  it('is empty the moment the browser leaves for the payment page', async () => {
    render(<CartProvider><Shop /></CartProvider>);
    await userEvent.click(screen.getByText('From Bella'));
    expect(localStorage.getItem('cart')).not.toContain('all of it');
    await userEvent.click(screen.getByText('Pay')); // keeps what is stored before React draws again
    expect(JSON.parse(document.title)).toEqual({ place: null, lines: [] });
  });
  it('survives closing the page, and nonsense in the storage', async () => {
    const { unmount } = render(<CartProvider><Shop /></CartProvider>);
    await userEvent.click(screen.getByText('From Bella'));
    unmount();
    render(<CartProvider><Shop /></CartProvider>);
    expect(screen.getByText('Bella: 1 for 420')).toBeTruthy();
    for (const odd of ['{', '{"place":{},"lines":[{}]}', 'null', '7']) {
      localStorage.setItem('cart', odd);
      const again = render(<CartProvider><Shop /></CartProvider>, { container: document.body.appendChild(document.createElement('div')) });
      expect(again.container.textContent).toContain('empty: 0');
      again.unmount();
    }
  });
});
