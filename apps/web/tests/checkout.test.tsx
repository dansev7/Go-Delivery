import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { api, token } from '@shared/api';
import App from '../src/App';

const place = { restaurant_id: 1, name: 'Bella Addis', opening_hours: null, average_delivery_time: 30, paused: false, menu: [], reviews: [] };
const dish = { menu_item_id: 7, name: 'Margherita', price: '420.00', options: [] };
const quote = { food_price: '420.00', discount: '0.00', customer_fee: '0.00', total_price: '420.00', promo_error: null, cash: true };

it('pressing again after a lost answer is the same order, and a change makes a new one', async () => {
  sessionStorage.clear();
  token.set('t');
  // The restaurant was busy when the dish was added; it is not any more
  localStorage.setItem('cart', JSON.stringify({ place: { ...place, paused: true }, lines: [{ key: '7', dish, choices: [], note: '', quantity: 1 }] }));
  vi.spyOn(api, 'get').mockImplementation(async (url: string) => ({
    data: url.includes('profile') ? { data: { user: { user_id: 5, name: 'Hanna', email: 'h@x.test', role: 'customer' } } } : url.includes('addresses') ? [{ address_id: 3, label: 'Home', address: 'Bole', note: null, latitude: null, longitude: null }] : url.includes('public/restaurants/1') ? place : [],
  }) as never);
  const sent: string[] = [];
  vi.spyOn(api, 'post').mockImplementation(async (url: string, body: unknown) => {
    if (url.endsWith('/quote')) return { data: quote } as never;
    sent.push((body as { requestId: string }).requestId);
    throw new Error('the answer was lost');
  });
  window.history.pushState({}, '', '/checkout');
  render(<App />);
  await userEvent.click(await screen.findByRole('radio', { name: /In cash/ }));
  const press = async (times: number) => { await userEvent.click(await screen.findByRole('button', { name: 'Order, pay in cash' })); await waitFor(() => expect(sent).toHaveLength(times)); };
  await press(1);
  await press(2);
  expect(sent[1]).toBe(sent[0]);
  await userEvent.type(screen.getByLabelText('Note for the rider'), 'Blue gate');
  await press(3);
  expect(sent[2]).not.toBe(sent[0]);
});
