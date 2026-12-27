// What the admin dashboard relies on
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { Client } = require('pg');
const { start, stop, call, placeOrder, confirmedOrder, deliveredOrder, users, env } = require('./helpers');

let restaurant;
before(async () => { ({ restaurant } = await start()); });
after(stop);

const as = 'admin';
const overview = async (days = 7) => (await call('GET', `/admin/overview?days=${days}`, { as })).data;
const orders = async (query = '') => (await call('GET', `/admin/orders?${query}`, { as })).data;
const ids = (list) => list.map((o) => o.order_id);
const sql = async (text) => {
  const db = new Client({ host: env.DB_HOST, port: env.DB_PORT, user: env.DB_USER, password: env.DB_PASSWORD, database: env.DB_NAME });
  await db.connect();
  await db.query(text).finally(() => db.end());
};

test('the overview counts paid orders and compares periods', async () => {
  const first = await overview();
  await placeOrder(); // never paid
  const { total_price } = await deliveredOrder();
  const second = await overview();
  assert.equal(second.orders, first.orders + 1);
  assert.equal(Number(second.revenue), Number(first.revenue) + Number(total_price));
  assert.equal(second.days.length, 7);
  assert.equal(second.days.at(-1).orders, (await overview(1)).orders);
  assert.equal(second.restaurants[0].name, restaurant.name);
  assert.equal((await call('GET', '/admin/overview?days=2', { as })).status, 400);
});

test('orders that need the office are found, and leave the list when solved', async () => {
  const [late, fine, refund] = [await confirmedOrder(), await confirmedOrder(), await confirmedOrder()];
  await call('PUT', `/riders/accept-order/${late.order_id}`, { as: 'rider' });
  await call('PUT', `/orders/${refund.order_id}/status`, { as: 'manager1', body: { order_status: 'cancelled' } });
  await sql(`UPDATE Orders SET promised_at = LOCALTIMESTAMP - INTERVAL '3 minutes' WHERE order_id = ${late.order_id}`);

  const problems = await orders('state=problem');
  const kind = (o) => problems.find((p) => p.order_id === o.order_id)?.problem;
  assert.deepEqual([late, fine, refund].map(kind), ['late', undefined, 'refund']);
  assert.equal((await overview()).problems, problems.length);

  await call('PUT', `/orders/${refund.order_id}/payment-status`, { as, body: { payment_status: 'refunded' } });
  await call('PUT', `/riders/mark-delivered/${late.order_id}`, { as: 'rider' });
  const left = ids(await orders('state=problem'));
  assert.ok(!left.includes(refund.order_id) && !left.includes(late.order_id));
});

test('orders can be searched, filtered and paged', async () => {
  const unpaid = await placeOrder();
  assert.deepEqual(ids(await orders(`search=${unpaid.order_id}`)), [unpaid.order_id]);
  assert.ok(ids(await orders('search=pizza%20house')).includes(unpaid.order_id));
  assert.deepEqual(await orders("search=' OR 1=1 --"), []);
  assert.ok(ids(await orders('state=unpaid')).includes(unpaid.order_id));
  assert.ok(!ids(await orders('state=active')).includes(unpaid.order_id));
  assert.ok(ids(await orders(`before=${unpaid.order_id}`)).every((id) => id < unpaid.order_id));
  assert.equal((await call('GET', '/admin/orders?state=constructor', { as })).status, 400);
});

test('accounts can be searched, and only by an admin', async () => {
  const { data } = await call('GET', '/admin/users?search=manager1@', { as });
  assert.deepEqual(data.data.users.map((u) => u.email), ['manager1@godelivery.test']);
  assert.equal(data.data.users[0].password, undefined);
  for (const who of ['customer', 'rider', 'manager1']) {
    for (const url of ['/admin/users', '/admin/orders', '/admin/overview']) assert.equal((await call('GET', url, { as: who })).status, 403, `${who} ${url}`);
  }
});

test('the office sees what each rider is doing; restaurants do not', async () => {
  const { order_id } = await confirmedOrder();
  await call('PUT', `/riders/accept-order/${order_id}`, { as: 'rider' });
  const rider = (await call('GET', '/riders/all-riders', { as })).data.find((r) => r.rider_id === users.rider.id);
  const { promised_at } = (await orders(`search=${order_id}`))[0];
  const delivery = rider.delivering.find((d) => d.order_id === order_id);
  assert.equal(new Date(delivery.promised_at).getTime(), new Date(promised_at).getTime());
  assert.match(delivery.promised_at, /[+-]\d\d:\d\d$/, 'the time says its zone');
  assert.ok(rider.delivered >= 1);
  const { data } = await call('GET', `/riders/${users.rider.id}`, { as: 'manager1' });
  assert.ok(!JSON.stringify(data).includes('rider@godelivery.test') && !JSON.stringify(data).includes('delivering'));
});
