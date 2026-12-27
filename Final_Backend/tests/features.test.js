// Checks the everyday features of the four apps. Usage: npm test
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { start, stop, call, login, register, placeOrder, confirmedOrder, deliveredOrder, users, env, API } = require('./helpers');

let restaurant, otherRestaurant, items;
before(async () => { ({ restaurant, otherRestaurant, items } = await start()); });
after(stop);

const menuFor = async (as, id = restaurant.restaurant_id) =>
  (await call('GET', `/menu-items/${as === 'customer' ? 'restaurant' : 'restaurants'}/${id}`, { as })).data;

test('a menu item keeps its photo when edited without a new one', async () => {
  const [item] = items;
  const { name, description, category } = item;
  const { status, data } = await call('PUT', `/menu-items/${item.menu_item_id}`, {
    as: 'manager1', body: { name, description, category, price: 399 },
  });
  assert.equal(status, 200);
  assert.equal(Number(data.price), 399);
  assert.equal(data.image, item.image);
  assert.equal(data.availability_status, item.availability_status);
});

test('customers cannot see or order unavailable items, and new items are available', async () => {
  const add = (body) => call('POST', `/menu-items/${restaurant.restaurant_id}`, {
    as: 'manager1', body: { price: 100, description: 'd', category: 'Pizza', ...body },
  });
  assert.equal((await add({ name: 'New item' })).data.availability_status, true);
  const { data: hidden } = await add({ name: 'Sold out', availability_status: false });
  assert.equal(hidden.availability_status, false);
  assert.ok((await menuFor('manager1')).some((i) => i.name === 'Sold out'));
  assert.ok(!(await menuFor('customer')).some((i) => i.name === 'Sold out'));
  assert.equal((await call('POST', `/orders/${restaurant.restaurant_id}`, {
    as: 'customer', body: { items: [{ menu_item_id: hidden.menu_item_id, quantity: 1 }], deliveryAddress: 'Test Street 1' },
  })).status, 400);
});

test('reviews keep their text and reach only the right restaurant', async () => {
  const [item] = items;
  await deliveredOrder();
  assert.equal((await call('POST', '/reviews', {
    as: 'customer', body: { menu_item_id: item.menu_item_id, restaurant_id: restaurant.restaurant_id, rating: 5, review_text: 'Great pizza' },
  })).status, 201);
  assert.equal((await call('POST', '/reviews', { as: 'customer', body: { menu_item_id: item.menu_item_id, rating: 9 } })).status, 400);
  const mine = await call('GET', `/reviews?restaurant_id=${restaurant.restaurant_id}`, { as: 'manager1' });
  assert.equal(mine.status, 200);
  assert.equal(mine.data[0].review_text, 'Great pizza');
  assert.equal(mine.data[0].customer_name, 'Test Customer');
  assert.equal(mine.data[0].food_name, item.name);
  assert.deepEqual((await call('GET', `/reviews?restaurant_id=${otherRestaurant.restaurant_id}`, { as: 'manager2' })).data, []);
});

test('a rider created by an admin can work straight away', async () => {
  const { data } = await register({ email: 'newrider@godelivery.test', role: 'rider', phone_number: '0911000099' }, 'admin');
  const id = data.data.user_id;
  const details = { vehicle_type: 'motorcycle', status: 'available', location: 'Bole, Addis Ababa' };
  const updated = await call('PUT', `/riders/${id}`, { as: 'admin', body: details });
  assert.equal(updated.status, 200);
  assert.equal(updated.data.vehicle_type, 'motorcycle');
  assert.equal((await call('PUT', `/riders/${id}`, { as: 'admin', body: { ...details, vehicle_type: 'rocket' } })).status, 400);
  assert.equal((await call('PUT', `/riders/${id}`, { as: 'customer', body: details })).status, 403);

  await login('newrider');
  const { order_id } = await confirmedOrder();
  assert.equal((await call('PUT', `/riders/accept-order/${order_id}`, { as: 'newrider', body: {} })).status, 200);
  assert.equal((await call('PUT', `/riders/mark-delivered/${order_id}`, { as: 'newrider', body: {} })).status, 200);

  // Deleting the rider removes the account but keeps the order
  assert.equal((await call('DELETE', `/riders/${id}`, { as: 'admin' })).status, 200);
  assert.equal((await call('GET', '/riders/delivered-orders', { as: 'newrider' })).status, 401);
  assert.equal((await call('GET', `/orders/${order_id}`, { as: 'customer' })).data.order_status, 'delivered');
});

test('the dashboards report real numbers', async () => {
  const before = (await call('GET', '/restaurants/dashboard', { as: 'manager1' })).data;
  const paid = await confirmedOrder();
  const cancelled = await confirmedOrder();
  await call('PUT', `/orders/${cancelled.order_id}/status`, { as: 'manager1', body: { order_status: 'cancelled' } });
  await placeOrder(); // never paid

  const after = (await call('GET', '/restaurants/dashboard', { as: 'manager1' })).data;
  assert.equal(after.totalRevenue - before.totalRevenue, Number(paid.total_price));
  assert.equal(after.ordersByMonth.length, 30);
  assert.equal(after.ordersByMonth.at(-1).total_orders, after.totalOrders);
  assert.equal(after.popularFood[0].name, items[0].name);

  const stats = (await call('GET', '/admin/stats', { as: 'admin' })).data;
  assert.equal(stats.ordersByMonth.length, 7);
  assert.equal(stats.ordersByMonth.reduce((sum, m) => sum + m.total_orders, 0), stats.totalOrders);
  assert.equal(stats.usersByRole.reduce((sum, r) => sum + r.count, 0), stats.totalUsers);
});

test('people can edit their own profile', async () => {
  const { status } = await call('PUT', `/users/update/${users.customer.id}`, {
    as: 'customer', body: { name: 'Renamed Customer', phone_number: '0911222333', address: 'Piassa' },
  });
  assert.equal(status, 200);
  const { user } = (await call('GET', '/users/profile', { as: 'customer' })).data.data;
  assert.equal(user.name, 'Renamed Customer');
  assert.equal(user.address, 'Piassa');
});

test('my orders are listed newest first', async () => {
  const { order_id } = await placeOrder();
  const { data } = await call('GET', `/order-items/customers/${users.customer.id}`, { as: 'customer' });
  assert.equal(data[0].order_id, order_id);
});

test('images are stored as files, checked by content and served with caching', async () => {
  const [item] = items;
  assert.match(item.image, /^\/uploads\/[0-9a-f]{64}\.jpg$/);
  const origin = API.replace('/api', '');
  const response = await fetch(origin + item.image);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('content-type'), 'image/jpeg');
  assert.match(response.headers.get('cache-control'), /immutable/);
  const base64 = Buffer.from(await response.arrayBuffer()).toString('base64');

  const update = (image) => call('PUT', `/menu-items/${item.menu_item_id}`, { as: 'manager1', body: { ...item, image } });
  // The same picture gets the same file, with or without the data: prefix
  assert.equal((await update(base64)).data.image, item.image);
  assert.equal((await update(`data:image/png;base64,${base64}`)).data.image, item.image);
  const fake = Buffer.from('<script>alert(1)</script>'.repeat(20)).toString('base64');
  assert.equal((await update(`data:image/jpeg;base64,${fake}`)).status, 400);
  assert.equal((await fetch(`${origin}/uploads/..%2f.env`)).status, 404);
});

test('images saved in the database by older versions are moved to files', async () => {
  const { Client } = require('pg');
  const { moveImagesToFiles } = require('../utils/images');
  const client = new Client({ host: env.DB_HOST, port: env.DB_PORT, user: env.DB_USER, password: env.DB_PASSWORD, database: env.DB_NAME });
  await client.connect();
  try {
    const { data } = await call('GET', '/restaurants', { as: 'customer' });
    const { restaurant_id, image } = data[0];
    const file = await fetch(API.replace('/api', '') + image);
    await client.query('UPDATE Restaurants SET image = $1 WHERE restaurant_id = $2', [Buffer.from(await file.arrayBuffer()).toString('base64'), restaurant_id]);
    assert.equal(await moveImagesToFiles(client), 1);
    assert.equal(await moveImagesToFiles(client), 0);
    const { rows } = await client.query('SELECT image FROM Restaurants WHERE restaurant_id = $1', [restaurant_id]);
    assert.equal(rows[0].image, image);
  } finally {
    await client.end();
  }
});
