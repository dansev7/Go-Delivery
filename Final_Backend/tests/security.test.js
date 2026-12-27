// Runs the real server against its own temporary database and a stand-in for
// Chapa, and checks that the attacks found in the security audit stay fixed.
// Usage: npm test   (needs PostgreSQL running, uses the login in .env)
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { spawn, execFileSync } = require('node:child_process');
const http = require('node:http');
const path = require('node:path');
const { Client } = require('pg');
const { ensureEnvFile } = require('../config/env');

ensureEnvFile();
const ROOT = path.join(__dirname, '..');
const DB_NAME = `go_delivery_test_${process.pid}`;
const PORT = 5099;
const CHAPA_PORT = 5098;
const API = `http://localhost:${PORT}/api`;
const PASSWORD = 'Test1234';
const env = {
  ...process.env,
  DB_NAME,
  PORT,
  NODE_ENV: 'test',
  CHAPA_URL: `http://localhost:${CHAPA_PORT}/v1`,
  CHAPA_AUTH: 'test-key',
  CHAPA_WEBHOOK_SECRET: '',
  NO_PROXY: 'localhost',
  no_proxy: 'localhost',
};

const chapa = { transactions: new Map() }; // reference -> { amount, status, ... }
let server, chapaServer, log = '';
const users = {};
let restaurant, otherRestaurant, items;

const adminDb = async (sql) => {
  const client = new Client({
    host: env.DB_HOST, port: env.DB_PORT, user: env.DB_USER, password: env.DB_PASSWORD, database: 'postgres',
  });
  await client.connect();
  await client.query(sql).finally(() => client.end());
};

const call = async (method, url, { as, body, token = as && users[as].token } = {}) => {
  const res = await fetch(API + url, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
    body: body && JSON.stringify(body),
  });
  return { status: res.status, data: await res.json().catch(() => null) };
};

const login = async (name, email = `${name}@godelivery.test`) => {
  const { status, data } = await call('POST', '/users/login', { body: { email, password: PASSWORD } });
  assert.equal(status, 200, `login ${name}`);
  users[name] = { token: data.token, id: data.user.user_id };
};

const register = (body, as) => call('POST', '/users/register', { as, body: { name: 'Test Person', password: PASSWORD, ...body } });

const placeOrder = async (as = 'customer') => {
  const { status, data } = await call('POST', `/orders/${restaurant.restaurant_id}`, {
    as, body: { items: [{ menu_item_id: items[0].menu_item_id, quantity: 2 }], deliveryAddress: 'Test Street 1' },
  });
  assert.equal(status, 201);
  return data;
};

const confirmedOrder = async () => {
  const order = await placeOrder();
  await call('PUT', `/orders/${order.order_id}/payment-status`, { as: 'admin', body: { payment_status: 'paid' } });
  const { status } = await call('PUT', `/orders/${order.order_id}/status`, { as: 'manager1', body: { order_status: 'confirmed' } });
  assert.equal(status, 200);
  return order;
};

before(async () => {
  chapaServer = http.createServer((req, res) => {
    let body = '';
    req.on('data', (chunk) => { body += chunk; }).on('end', () => {
      const reply = (status, data) => {
        res.writeHead(status, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(data));
      };
      if (req.url === '/v1/transaction/initialize') {
        const data = JSON.parse(body);
        chapa.transactions.set(data.tx_ref, { ...data, status: 'pending' });
        return reply(200, { status: 'success', data: { checkout_url: 'http://checkout.test/pay' } });
      }
      const transaction = chapa.transactions.get(req.url.split('/').pop());
      return transaction ? reply(200, { status: 'success', data: transaction }) : reply(404, { status: 'failed' });
    });
  }).listen(CHAPA_PORT);

  execFileSync(process.execPath, ['setup-db.js'], { cwd: ROOT, env, stdio: 'pipe' });
  execFileSync(process.execPath, ['seed-dev.js'], { cwd: ROOT, env, stdio: 'pipe' });
  server = spawn(process.execPath, ['server.js'], { cwd: ROOT, env });
  server.stdout.on('data', (chunk) => { log += chunk; });
  server.stderr.on('data', (chunk) => { log += chunk; });
  for (let attempt = 0; ; attempt += 1) {
    try { await fetch(`http://localhost:${PORT}/health`); break; } catch (error) {
      if (attempt > 50) throw new Error(`Server did not start:\n${log}`);
      await new Promise((resolve) => { setTimeout(resolve, 100); });
    }
  }

  for (const name of ['admin', 'manager1', 'manager2', 'customer', 'rider']) await login(name);
  assert.equal((await register({ email: 'other@godelivery.test' })).status, 201);
  await login('other');
  const { data: restaurants } = await call('GET', '/restaurants', { as: 'customer' });
  restaurant = restaurants.find((r) => r.manager_id === users.manager1.id);
  otherRestaurant = restaurants.find((r) => r.manager_id === users.manager2.id);
  ({ data: items } = await call('GET', `/menu-items/restaurant/${restaurant.restaurant_id}`, { as: 'customer' }));
});

after(async () => {
  chapaServer.close();
  if (server) {
    server.kill();
    await new Promise((resolve) => { server.once('exit', resolve); });
  }
  await adminDb(`DROP DATABASE IF EXISTS "${DB_NAME}"`);
});

test('the public cannot create staff or admin accounts', async () => {
  for (const role of ['admin', 'restaurant_manager', 'rider']) {
    assert.equal((await register({ email: `evil-${role}@godelivery.test`, role })).status, 403);
    assert.equal((await register({ email: `evil-${role}@godelivery.test`, role }, 'customer')).status, 403);
  }
});

test('an admin can create staff accounts', async () => {
  const { status, data } = await register({ email: 'rider2@godelivery.test', role: 'rider' }, 'admin');
  assert.equal(status, 201);
  assert.equal(data.data.password, undefined);
  await login('rider2');
});

test('sign-up rejects weak passwords, bad emails and duplicates in other letter case', async () => {
  assert.equal((await register({ email: 'weak@godelivery.test', password: 'x' })).status, 400);
  assert.equal((await register({ email: 'weak@godelivery.test', password: 'alllowercase1' })).status, 400);
  assert.equal((await register({ email: 'not-an-email' })).status, 400);
  assert.equal((await register({ email: 'CUSTOMER@godelivery.test' })).status, 409);
});

test('login ignores letter case and does not reveal which emails exist', async () => {
  await login('customer', 'Customer@GoDelivery.test');
  const wrong = await call('POST', '/users/login', { body: { email: 'manager2@godelivery.test', password: 'Wrong123' } });
  const unknown = await call('POST', '/users/login', { body: { email: 'nobody@godelivery.test', password: 'Wrong123' } });
  assert.equal(wrong.status, 401);
  assert.deepEqual(wrong, unknown);
  assert.equal((await call('POST', '/users/login', { body: { email: { x: 1 }, password: 'x' } })).status, 400);
});

test('the server decides the price, fee and statuses of an order', async () => {
  const { status, data } = await call('POST', `/orders/${restaurant.restaurant_id}`, {
    as: 'customer',
    body: {
      items: [{ menu_item_id: items[0].menu_item_id, quantity: 2, price: 0.01 }, { menu_item_id: items[1].menu_item_id, quantity: 1 }],
      deliveryAddress: 'Test Street 1',
      totalPrice: 1, orderStatus: 'confirmed', paymentStatus: 'paid', deliveryFee: 0,
    },
  });
  assert.equal(status, 201);
  assert.equal(Number(data.total_price), Number(items[0].price) * 2 + Number(items[1].price));
  assert.equal(data.order_status, 'pending');
  assert.equal(data.payment_status, 'pending');
  assert.equal(Number(data.delivery_fee), 25);
  const saved = await call('GET', `/order-items/${data.order_id}`, { as: 'customer' });
  assert.equal(saved.data.length, 2);
});

test('invalid carts are rejected', async () => {
  const order = (body, id = restaurant.restaurant_id) => call('POST', `/orders/${id}`, { as: 'customer', body });
  const [{ menu_item_id }] = items;
  const deliveryAddress = 'Test Street 1';
  assert.equal((await order({ items: [{ menu_item_id, quantity: -3 }], deliveryAddress })).status, 400);
  assert.equal((await order({ items: [{ menu_item_id, quantity: 1.5 }], deliveryAddress })).status, 400);
  assert.equal((await order({ items: [], deliveryAddress })).status, 400);
  assert.equal((await order({ items: [{ menu_item_id, quantity: 1 }], deliveryAddress: '  ' })).status, 400);
  assert.equal((await order({ items: [{ menu_item_id, quantity: 1 }], deliveryAddress }, otherRestaurant.restaurant_id)).status, 400);
});

test('nobody else can see or change a customer\'s order', async () => {
  const { order_id } = await placeOrder();
  for (const as of ['other', 'manager2', 'rider']) {
    assert.equal((await call('GET', `/orders/${order_id}`, { as })).status, 403, `${as} reads`);
    assert.equal((await call('GET', `/order-items/${order_id}`, { as })).status, 403, `${as} reads items`);
    assert.equal((await call('PUT', `/orders/${order_id}/status`, { as, body: { order_status: 'delivered' } })).status, 403, `${as} status`);
    assert.equal((await call('PUT', `/orders/${order_id}/payment-status`, { as, body: { payment_status: 'paid' } })).status, 403, `${as} payment`);
    assert.equal((await call('DELETE', `/orders/${order_id}`, { as })).status, 403, `${as} deletes`);
    assert.equal((await call('GET', '/orders', { as })).status, 403, `${as} lists all`);
  }
  assert.equal((await call('GET', `/order-items/customers/${users.customer.id}`, { as: 'other' })).status, 403);
  assert.equal((await call('GET', `/orders/restaurant/${restaurant.restaurant_id}`, { as: 'manager2' })).status, 403);
  assert.equal((await call('GET', `/orders/manager/${users.manager1.id}`, { as: 'manager2' })).status, 403);
  // Not even the customer can mark it as paid
  assert.equal((await call('PUT', `/orders/${order_id}/payment-status`, { as: 'customer', body: { payment_status: 'paid' } })).status, 403);
  assert.equal((await call('GET', `/orders/${order_id}`, { as: 'customer' })).status, 200);
  assert.equal((await call('GET', `/orders/${order_id}`, { as: 'manager1' })).status, 200);
});

test('a restaurant can only confirm paid orders, and not after pickup', async () => {
  const { order_id } = await placeOrder();
  const confirm = () => call('PUT', `/orders/${order_id}/status`, { as: 'manager1', body: { order_status: 'confirmed' } });
  assert.equal((await confirm()).status, 409);
  await call('PUT', `/orders/${order_id}/payment-status`, { as: 'admin', body: { payment_status: 'paid' } });
  assert.equal((await confirm()).status, 200);
  assert.equal((await call('PUT', `/orders/${order_id}/status`, { as: 'manager1', body: { order_status: 'delivered' } })).status, 403);
  assert.equal((await call('PUT', `/riders/accept-order/${order_id}`, { as: 'rider', body: {} })).status, 200);
  assert.equal((await call('PUT', `/orders/${order_id}/status`, { as: 'manager1', body: { order_status: 'cancelled' } })).status, 409);
});

test('an order is only paid once Chapa confirms the right amount', async () => {
  const order = await placeOrder();
  const verify = () => call('GET', `/chapa/verify-payment/${order.order_id}`, { as: 'customer' });
  const pay = (as) => call('POST', '/chapa/initiate-payment', { as, body: { order_id: order.order_id, amount: 1 } });

  assert.equal((await pay('other')).status, 404);
  assert.equal((await call('POST', '/chapa/initiate-payment', { body: { order_id: order.order_id } })).status, 401);
  const started = await pay('customer');
  assert.equal(started.status, 200);
  assert.ok(started.data.checkout_url);
  const [reference, transaction] = [...chapa.transactions].at(-1);
  assert.equal(Number(transaction.amount), Number(order.total_price));

  assert.equal((await verify()).data.payment_status, 'pending');
  // A forged webhook changes nothing
  await call('POST', '/chapa/webhook', { body: { tx_ref: reference, status: 'success' } });
  assert.equal((await verify()).data.payment_status, 'pending');
  // Paying too little changes nothing
  Object.assign(transaction, { status: 'success', amount: 1 });
  assert.equal((await verify()).data.payment_status, 'pending');
  transaction.amount = order.total_price;
  assert.equal((await verify()).data.payment_status, 'paid');
  // No second charge
  const again = await pay('customer');
  assert.equal(again.data.paymentStatus, 'paid');
  assert.equal(again.data.checkout_url, undefined);
});

test('Chapa\'s callback confirms a payment even if the app was closed', async () => {
  const order = await placeOrder();
  await call('POST', '/chapa/initiate-payment', { as: 'customer', body: { order_id: order.order_id } });
  const [reference, transaction] = [...chapa.transactions].at(-1);
  transaction.status = 'success';
  await call('GET', `/chapa/callback?trx_ref=${reference}&status=success`);
  assert.equal((await call('GET', `/orders/${order.order_id}`, { as: 'customer' })).data.payment_status, 'paid');
});

test('managers can only edit their own restaurant and menu', async () => {
  const [item] = items;
  assert.equal((await call('PUT', `/menu-items/${item.menu_item_id}`, { as: 'manager2', body: { ...item, price: 0.5 } })).status, 403);
  assert.equal((await call('PUT', `/restaurants/${users.manager1.id}`, { as: 'manager2', body: { name: 'Hacked', location: 'x' } })).status, 403);
  assert.equal((await call('PUT', `/menu-items/${item.menu_item_id}`, { as: 'manager1', body: { ...item, price: -5 } })).status, 400);
  assert.equal((await call('PUT', `/menu-items/${item.menu_item_id}`, { as: 'manager1', body: item })).status, 200);
  assert.equal((await call('PUT', `/restaurants/${users.manager1.id}`, { as: 'manager1', body: restaurant })).status, 200);
});

test('only one of two riders gets an order', async () => {
  const early = await confirmedOrder();
  assert.equal((await call('PUT', `/riders/accept-order/${early.order_id}`, { as: 'rider2', body: {} })).status, 403, 'unregistered rider');
  assert.equal((await call('POST', '/riders/register', {
    as: 'rider2', body: { vehicle_type: 'bicycle', status: 'available', location: 'Bole, Addis Ababa' },
  })).status, 201);
  for (let round = 0; round < 10; round += 1) {
    const { order_id } = await confirmedOrder();
    const results = await Promise.all(['rider', 'rider2'].map((as) => call('PUT', `/riders/accept-order/${order_id}`, { as, body: {} })));
    assert.deepEqual(results.map((r) => r.status).sort(), [200, 409]);
    const loser = results[0].status === 200 ? 'rider2' : 'rider';
    assert.equal((await call('PUT', `/riders/mark-delivered/${order_id}`, { as: loser, body: {} })).status, 400);
  }
});

test('rider data is private', async () => {
  assert.equal((await call('GET', `/earnings/${users.rider.id}`)).status, 401);
  assert.equal((await call('GET', `/earnings/${users.rider.id}`, { as: 'customer' })).status, 403);
  assert.equal((await call('GET', `/earnings/${users.rider.id}`, { as: 'rider' })).status, 200);
  assert.equal((await call('GET', `/riders/${users.rider.id}`, { as: 'customer' })).status, 403);
  assert.equal((await call('PUT', `/riders/status/${users.rider.id}`, { as: 'customer', body: { status: 'offline' } })).status, 403);
  assert.equal((await call('GET', '/deliveries')).status, 401);
  assert.equal((await call('GET', '/branches')).status, 401);
});

test('reviews can only be changed by their author', async () => {
  const { data: review } = await call('POST', '/reviews', { as: 'customer', body: { menu_item_id: items[0].menu_item_id, rating: 5 } });
  const url = `/reviews/${review.review_id}`;
  assert.equal((await call('PUT', url, { as: 'other', body: { rating: 1 } })).status, 404);
  assert.equal((await call('DELETE', url, { as: 'other' })).status, 404);
  assert.equal((await call('PUT', url, { as: 'customer', body: { rating: 4 } })).status, 200);
  assert.equal((await call('DELETE', url, { as: 'customer' })).status, 204);
});

test('passwords can only be changed by their owner, who knows the old one', async () => {
  const change = (as, id, body) => call('POST', `/users/${id}/change-password`, { as, body });
  const good = { previousPassword: PASSWORD, newPassword: 'NewPass123' };
  assert.equal((await change('customer', users.other.id, good)).status, 403);
  assert.equal((await change('other', users.other.id, { ...good, previousPassword: 'Wrong123' })).status, 400);
  assert.equal((await change('other', users.other.id, { ...good, newPassword: 'short' })).status, 400);
  assert.equal((await change('other', users.other.id, good)).status, 200);
});

test('forged tokens and unsigned billing events are rejected', async () => {
  const jwt = require('jsonwebtoken');
  const token = jwt.sign({ userId: users.admin.id }, 'jwt_secret_key_for_food_delivery_app_2024');
  assert.equal((await call('GET', '/admin/users', { token })).status, 401);
  assert.equal((await call('POST', '/billing/webhook', { body: { event: 'charge.success', data: {} } })).status, 401);
});

test('the server refuses to start with the leaked JWT secret', () => {
  assert.throws(() => execFileSync(process.execPath, ['server.js'], {
    cwd: ROOT, stdio: 'pipe', timeout: 5000,
    env: { ...env, PORT: 5097, JWT_SECRET: 'jwt_secret_key_for_food_delivery_app_2024' },
  }), /JWT_SECRET is missing or unsafe/);
});

test('errors and logs do not leak internals, tokens or addresses', async () => {
  const bad = await call('POST', '/reviews', { as: 'customer', body: { menu_item_id: items[0].menu_item_id, rating: 'abc' } });
  assert.equal(bad.status, 500);
  assert.equal(bad.data.error, undefined);
  assert.equal((await call('GET', '/orders/abc', { as: 'customer' })).status, 400);
  assert.ok(!log.includes(users.customer.token));
  assert.ok(!log.includes('Test Street 1'));
});

// Last: this uses up the login attempts
test('password guessing is stopped', async () => {
  const guess = (email) => call('POST', '/users/login', { body: { email, password: 'Wrong123' } });
  for (let attempt = 0; attempt < 10; attempt += 1) assert.equal((await guess('admin@godelivery.test')).status, 401);
  assert.equal((await guess('admin@godelivery.test')).status, 429);
  assert.equal((await guess('ADMIN@godelivery.test ')).status, 429);
  assert.equal((await guess('manager1@godelivery.test')).status, 401, 'other accounts still work');
});
