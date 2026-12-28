// Follows orders from payment to delivery, and what stays when things are deleted
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { start, stop, call, login, register, placeOrder, confirmedOrder, deliveredOrder, users } = require('./helpers');

let restaurant, items;
before(async () => { ({ restaurant, items } = await start()); });
after(stop);

const available = async (id) => (await call('GET', '/riders/available-orders', { as: 'rider' })).data.find((o) => o.order_id === id);
const order = async (id, as = 'customer') => (await call('GET', `/orders/${id}`, { as })).data;
const finish = async (id) => { for (const step of ['picked-up', 'mark-delivered']) await call('PUT', `/riders/${step}/${id}`, { as: 'rider' }); };
const minutesFromNow = (time) => (new Date(time) - Date.now()) / 60000;

test('a rider can take an order that is still cooking', async () => {
  const { order_id } = await confirmedOrder();
  assert.equal((await call('PUT', `/orders/${order_id}/status`, { as: 'manager1', body: { order_status: 'preparing' } })).status, 200);
  assert.ok(await available(order_id));
  assert.equal((await call('PUT', `/riders/accept-order/${order_id}`, { as: 'rider' })).status, 200);
  assert.equal(await available(order_id), undefined);
  await finish(order_id);
});

test('every step of an order records its time', async () => {
  const { order_id } = await confirmedOrder();
  let current = await order(order_id);
  assert.ok(Math.abs(minutesFromNow(current.paid_at)) < 1);
  assert.ok(Math.abs(minutesFromNow(current.promised_at) - restaurant.average_delivery_time) < 1);
  assert.ok(current.confirmed_at && !current.picked_up_at && !current.delivery_time);
  await call('PUT', `/riders/accept-order/${order_id}`, { as: 'rider' });
  current = await order(order_id);
  assert.ok(current.rider_accepted_at && !current.picked_up_at, 'accepting is not picking up');
  assert.equal((await call('PUT', `/riders/mark-delivered/${order_id}`, { as: 'rider' })).status, 409, 'nor can it be delivered yet');
  await call('PUT', `/riders/picked-up/${order_id}`, { as: 'rider' });
  assert.ok((await order(order_id)).picked_up_at);
  await call('PUT', `/riders/mark-delivered/${order_id}`, { as: 'rider' });
  assert.ok(Math.abs(minutesFromNow((await order(order_id)).delivery_time)) < 1);
});

test('customers see who brings the food, and riders see phone numbers only for their orders', async () => {
  const { order_id } = await confirmedOrder();
  const waiting = await available(order_id);
  assert.equal(waiting.restaurant_name, restaurant.name);
  assert.equal(waiting.restaurant_location, restaurant.location);
  assert.equal(waiting.item_count, 2);
  assert.ok(!JSON.stringify(waiting).includes('0911000004'), 'customer phone is hidden');
  assert.equal((await order(order_id)).rider_name, null);
  await call('PUT', `/riders/accept-order/${order_id}`, { as: 'rider' });
  const { data: mine } = await call('GET', '/riders/accepted-orders', { as: 'rider' });
  assert.equal(mine.find((o) => o.order_id === order_id).phone_number, '0911000004');
  const { rider_name, rider_phone, rider_vehicle } = await order(order_id);
  assert.deepEqual({ rider_name, rider_phone, rider_vehicle }, { rider_name: 'Test Rider', rider_phone: '0911000005', rider_vehicle: 'motorcycle' });
  await finish(order_id);
});

test('a customer\'s orders come as one row each, with a summary', async () => {
  const { order_id } = await placeOrder();
  const { data } = await call('GET', '/orders/customer/orders', { as: 'customer' });
  assert.equal(data[0].order_id, order_id);
  assert.equal(data[0].item_summary, `2 ${items[0].name}`);
  assert.equal(new Set(data.map((o) => o.order_id)).size, data.length);
});

test('ratings follow the reviews, and only delivered dishes can be rated', async () => {
  const [item, never] = items;
  const rate = (as, menu_item_id, rating) => call('POST', '/reviews', { as, body: { menu_item_id, rating, review_text: 'ok' } });
  assert.equal((await rate('customer', never.menu_item_id, 5)).status, 403);
  assert.equal((await rate('other', item.menu_item_id, 1)).status, 403);
  await deliveredOrder();
  const ratings = async () => {
    const { data: list } = await call('GET', '/restaurants', { as: 'customer' });
    const { rating, rating_count } = list.find((r) => r.restaurant_id === restaurant.restaurant_id);
    return [Number(rating), rating_count];
  };
  const { data: review } = await rate('customer', item.menu_item_id, 5);
  assert.deepEqual(await ratings(), [5, 1]);
  assert.equal((await rate('customer', item.menu_item_id, 3)).data.review_id, review.review_id, 'rating again replaces');
  assert.deepEqual(await ratings(), [3, 1]);
  await call('DELETE', `/reviews/${review.review_id}`, { as: 'customer' });
  assert.deepEqual(await ratings(), [0, 0]);
});

test('paid orders cannot be deleted, unpaid ones can', async () => {
  const paid = await confirmedOrder();
  assert.equal((await call('DELETE', `/orders/${paid.order_id}`, { as: 'manager1' })).status, 409);
  assert.equal((await call('DELETE', `/orders/${paid.order_id}`, { as: 'admin' })).status, 409);
  const unpaid = await placeOrder();
  assert.equal((await call('DELETE', `/orders/${unpaid.order_id}`, { as: 'manager1' })).status, 200);
});

test('earnings count today and each of the last 7 days', async () => {
  const before = (await call('GET', `/earnings/${users.rider.id}`, { as: 'rider' })).data;
  await deliveredOrder();
  const now = (await call('GET', `/earnings/${users.rider.id}`, { as: 'rider' })).data;
  for (const field of ['today_earnings', 'week_earnings', 'month_earnings', 'all_time_earnings']) {
    assert.equal(now[field] - before[field], 25, field);
  }
  assert.equal(now.days.length, 7);
  assert.equal(now.days[6].deliveries, now.today_deliveries);
});

test('the map shows where restaurants are', async () => {
  const { data } = await call('GET', '/branches', { as: 'rider' });
  const pin = data.find((p) => p.title === restaurant.name);
  assert.ok(Math.abs(pin.latitude - 9) < 0.5 && Math.abs(pin.longitude - 38.8) < 0.5);
});

// Last, because it removes what the other tests use
test('deleting dishes, customers and restaurants keeps the orders', async () => {
  await register({ email: 'leaving@godelivery.test', phone_number: '0911777777' });
  await login('leaving');
  const { order_id } = await placeOrder('leaving');
  assert.equal((await call('DELETE', `/menu-items/${items[0].menu_item_id}`, { as: 'manager1' })).status, 200);
  const { data: menu } = await call('GET', `/menu-items/restaurant/${restaurant.restaurant_id}`, { as: 'customer' });
  assert.ok(!menu.some((i) => i.menu_item_id === items[0].menu_item_id));

  assert.equal((await call('DELETE', `/admin/users/${users.leaving.id}`, { as: 'admin' })).status, 200);
  assert.equal((await call('GET', '/orders/customer/orders', { as: 'leaving' })).status, 401);
  const list = JSON.stringify((await call('GET', '/admin/users?limit=100', { as: 'admin' })).data);
  assert.ok(!list.includes('leaving@') && !list.includes('0911777777') && !list.includes('deleted.invalid'));

  assert.equal((await call('DELETE', `/restaurants/${restaurant.restaurant_id}`, { as: 'admin' })).status, 200);
  const { data: open } = await call('GET', '/restaurants', { as: 'customer' });
  assert.ok(!open.some((r) => r.restaurant_id === restaurant.restaurant_id));
  assert.equal((await call('POST', `/orders/${restaurant.restaurant_id}`, {
    as: 'customer', body: { items: [{ menu_item_id: items[1].menu_item_id, quantity: 1 }], deliveryAddress: 'Test Street 1' },
  })).status, 400);
  assert.equal((await order(order_id, 'admin')).item_summary, `2 ${items[0].name}`);
});
