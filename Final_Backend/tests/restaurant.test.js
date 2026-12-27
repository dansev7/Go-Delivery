// What the restaurant dashboard relies on
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { start, stop, call, placeOrder, confirmedOrder, deliveredOrder, users } = require('./helpers');

let restaurant;
before(async () => { ({ restaurant } = await start()); });
after(stop);

const as = 'manager1';
const update = (body, who = as) => call('PUT', `/restaurants/${users[who].id}`, { as: who, body });
const orders = async (query = '') => (await call('GET', `/orders/restaurant/${restaurant.restaurant_id}${query}`, { as })).data;

test('changing one detail of a restaurant leaves the others alone', async () => {
  const { status, data } = await update({ latitude: 9.01, longitude: 38.75 });
  assert.equal(status, 200);
  assert.deepEqual([data.latitude, data.longitude], [9.01, 38.75]);
  for (const field of ['name', 'location', 'phone_number', 'image', 'average_delivery_time', 'category']) {
    assert.equal(data[field], restaurant[field], field);
  }
  assert.deepEqual(data.opening_hours, restaurant.opening_hours);
});

test('wrong restaurant details are refused', async () => {
  for (const body of [{ name: ' ' }, { name: null }, { average_delivery_time: 0 }, { average_delivery_time: 'soon' },
    { latitude: 91, longitude: 38 }, { latitude: 9 }, { latitude: '9', longitude: '38' }]) {
    assert.equal((await update(body)).status, 400, JSON.stringify(body));
  }
  assert.equal((await call('POST', '/restaurants', { as, body: { name: 'Second place' } })).status, 409);
});

test('the kitchen sees paid orders with their dishes until they arrive', async () => {
  const unpaid = await placeOrder();
  const paid = await confirmedOrder();
  const done = await deliveredOrder();
  const active = await orders('?active=true');
  const ids = active.map((o) => o.order_id);
  assert.ok(ids.includes(paid.order_id) && !ids.includes(unpaid.order_id) && !ids.includes(done.order_id));
  const order = active.find((o) => o.order_id === paid.order_id);
  assert.equal(order.items[0].quantity, 2);
  assert.equal(order.customer_name, 'Test Customer');

  const all = await orders();
  assert.ok([unpaid, paid, done].every((o) => all.some((a) => a.order_id === o.order_id)));
  assert.ok((await orders(`?before=${done.order_id}`)).every((o) => o.order_id < done.order_id));
});

test('sales leave out unpaid and cancelled orders', async () => {
  const sales = async () => (await call('GET', '/restaurants/sales?days=7', { as })).data;
  const before = await sales();
  await placeOrder();
  assert.deepEqual(await sales(), before);
  const cancelled = await confirmedOrder();
  await call('PUT', `/orders/${cancelled.order_id}/status`, { as, body: { order_status: 'cancelled' } });
  const { total_price } = await deliveredOrder();
  const after = await sales();
  assert.equal(after.orders, before.orders + 1);
  assert.equal(after.cancelled, before.cancelled + 1);
  assert.equal(Number(after.revenue), Number(before.revenue) + Number(total_price));
  assert.equal(after.days.length, 7);
  assert.equal(after.days.at(-1).orders, after.orders);
  assert.ok(after.dishes[0].sold >= 2);
  assert.equal((await call('GET', '/restaurants/sales?days=8', { as })).status, 400);
  assert.equal((await call('GET', '/restaurants/sales', { as: 'customer' })).status, 403);
});
