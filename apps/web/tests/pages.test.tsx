import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { api, token } from '@shared/api';
import App from '../src/App';

const place = { restaurant_id: 1, name: 'Bella Addis', location: 'Bole', phone_number: null, image: null, logo: null, opening_hours: null, average_delivery_time: 30, category: 'Pizza', rating: '4.50', rating_count: 9, latitude: null, longitude: null, paused: false };
const dish = { menu_item_id: 7, restaurant_id: 1, name: 'Margherita', price: '420.00', description: 'Tomato', image: null, category: 'Pizza', rating: '0', rating_count: 0, options: [] };
const customer = { user_id: 5, name: 'Hanna Bekele', email: 'h@x.test', role: 'customer', phone_number: null, address: null, profile_picture: null };

let get: ReturnType<typeof vi.spyOn>;
beforeEach(() => {
  get = vi.spyOn(api, 'get').mockImplementation(async (url: string) => {
    const answers: [RegExp, unknown][] = [
      [/public\/restaurants\/1$/, { ...place, menu: [dish], reviews: [] }], [/public\/restaurants$/, [place, { ...place, restaurant_id: 2, name: 'Closed Kitchen', paused: true }]], [/public\/categories/, []], [/public\/popular/, []],
      [/public\/search/, { dishes: [{ ...dish, restaurant_name: 'Bella Addis', average_delivery_time: 30, open: true, sold: 3, distance_km: null }], total: 1, exact: true, wants: { tastes: [], foreign_money: false } }],
      [/users\/profile/, { data: { user: customer } }], [/favorites|addresses|orders|complaints/, []], [/suggestions/, { personal: false, dishes: [] }],
    ];
    return { data: answers.find(([test]) => test.test(url))?.[1] ?? null } as never;
  });
});
const open = (path: string) => { window.history.pushState({}, '', path); return render(<App />); };

describe('visitors', () => {
  it('find a dish by wish and put it into their order without an account', async () => {
    open('/food?q=pizza%20under%20500');
    await userEvent.click(await screen.findByRole('link', { name: /Margherita/ }));
    await userEvent.click(await screen.findByRole('button', { name: 'Add for 420 Br' }));
    expect(await screen.findByRole('link', { name: /Your order, 1 dish, 420 Br/ })).toBeTruthy();
    expect(get.mock.calls.some(([url]: unknown[]) => String(url).includes('q=pizza+under+500'))).toBe(true);
  });
  it('are asked to sign in for their orders, and come back there', async () => {
    vi.spyOn(api, 'post').mockResolvedValue({ data: { token: 't', user: customer } });
    open('/orders');
    await userEvent.type(await screen.findByLabelText('Email'), 'h@x.test');
    await userEvent.type(screen.getByLabelText('Password'), 'secret');
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    await waitFor(() => expect(window.location.pathname).toBe('/orders'));
  });
  it('are never sent to another website after signing in', async () => {
    token.set('t');
    for (const evil of ['//evil.example', 'https://evil.example', '/\\evil.example', 'javascript:alert(1)']) {
      const { unmount } = open(`/sign-in?to=${encodeURIComponent(evil)}`);
      await waitFor(() => expect(window.location.pathname).toBe('/food'));
      unmount();
    }
  });
  it('see which restaurants take no orders', async () => {
    open('/food');
    expect(await screen.findByText('Too busy for new orders')).toBeTruthy();
    await userEvent.click(screen.getByRole('button', { name: 'Open now' }));
    expect(screen.queryByText('Closed Kitchen')).toBeNull();
  });
});

describe('staff', () => {
  it('cannot use the website with their account', async () => {
    vi.spyOn(api, 'post').mockResolvedValue({ data: { token: 't', user: { ...customer, role: 'admin' } } });
    open('/sign-in');
    await userEvent.type(await screen.findByLabelText('Email'), 'a@x.test');
    await userEvent.type(screen.getByLabelText('Password'), 'secret');
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    expect((await screen.findByRole('alert')).textContent).toContain('for customers');
    expect(token.get()).toBeNull();
  });
});
