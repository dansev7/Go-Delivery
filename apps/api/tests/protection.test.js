// Limits and logins that protect everybody's data
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { start, stop, call, login, deliveredOrder, users, API, PASSWORD } = require('./helpers');

let restaurant, items;
before(async () => { ({ restaurant, items } = await start()); });
after(stop);

const works = async (token) => (await call('GET', '/users/profile', { token })).status;

test('changing the password ends every other login, but not the one that did it', async () => {
  const stolen = users.other.token;
  await login('other');
  const { status, data } = await call('POST', `/users/${users.other.id}/change-password`, {
    as: 'other', body: { previousPassword: PASSWORD, newPassword: 'NewPass123' },
  });
  assert.equal(status, 200);
  assert.deepEqual([await works(stolen), await works(users.other.token), await works(data.token)], [401, 401, 200]);
});

test('an admin who sets a new password ends the logins of that person', async () => {
  const { status, data } = await call('PUT', `/users/update/${users.manager2.id}`, { as: 'admin', body: { password: 'NewPass123' } });
  assert.equal(status, 200);
  assert.equal(data.token, undefined);
  assert.equal(await works(users.manager2.token), 401);
  await call('PUT', `/users/update/${users.rider.id}`, { as: 'admin', body: { address: 'Bole' } });
  assert.equal(await works(users.rider.token), 200, 'other changes do not');
});

test('large requests are accepted only from signed-in people, where photos belong', async () => {
  const body = { email: 'a@b.cd', password: 'x'.repeat(200 * 1024) };
  assert.equal((await call('POST', '/users/login', { body })).status, 413);
  assert.equal((await call('POST', '/reviews', { as: 'customer', body })).status, 413);
  assert.equal((await call('PUT', `/users/update/${users.customer.id}`, { as: 'customer', body: { profile_picture: 'x'.repeat(200 * 1024) } })).status, 400);
});

test('a restaurant cannot be rated without having received a dish from it', async () => {
  const rate = (body) => call('POST', '/reviews', { as: 'customer', body: { rating: 1, ...body } });
  assert.equal((await rate({ restaurant_id: restaurant.restaurant_id })).status, 400);
  assert.equal((await rate({ menu_item_id: items[0].menu_item_id, restaurant_id: 1 })).status, 403);
});

test('answers carry security headers and are compressed', async () => {
  const response = await fetch(`${API}/restaurants`, { headers: { Authorization: `Bearer ${users.customer.token}` } });
  assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(response.headers.get('x-frame-options'), 'DENY');
  assert.equal(response.headers.get('content-encoding'), 'gzip');
  assert.ok((await response.json()).length >= 2);
  assert.equal(response.headers.get('x-powered-by'), null);
});

test('reviews and deliveries come in pages, with totals for reviews', async () => {
  const { order_id } = await deliveredOrder();
  await call('POST', '/reviews', { as: 'customer', body: { menu_item_id: items[0].menu_item_id, rating: 5 } });
  const url = `/reviews?restaurant_id=${restaurant.restaurant_id}`;
  const [review] = (await call('GET', url, { as: 'manager1' })).data;
  assert.equal(review.food_name, items[0].name);
  assert.ok((await call('GET', `${url}&rating=low`, { as: 'manager1' })).data.every((r) => r.rating < 4));
  assert.ok((await call('GET', `${url}&before=${review.review_id}`, { as: 'manager1' })).data.every((r) => r.review_id < review.review_id));
  assert.equal((await call('GET', '/reviews', { as: 'manager1' })).status, 400);
  const { data } = await call('GET', `/reviews/summary/${restaurant.restaurant_id}`, { as: 'manager1' });
  assert.ok(data.stars.find((s) => s.rating === 5).count >= 1);
  assert.ok(data.dishes.some((d) => d.name === items[0].name));

  assert.equal((await call('GET', '/riders/delivered-orders', { as: 'rider' })).data[0].order_id, order_id);
  assert.deepEqual((await call('GET', '/riders/delivered-orders?page=2', { as: 'rider' })).data, []);
});

// Last: this uses up the requests of one person
test('one person cannot flood the server, and others notice nothing', async () => {
  const answers = await Promise.all(Array.from({ length: 330 }, () => call('GET', '/categories', { as: 'customer' })));
  const count = (status) => answers.filter((a) => a.status === status).length;
  assert.ok(count(429) >= 30 && count(200) + count(429) === 330);
  assert.equal(await works(users.rider.token), 200);
});
