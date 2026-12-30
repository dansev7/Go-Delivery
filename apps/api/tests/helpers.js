// Runs the real server against its own temporary database and a stand-in for Chapa.
// Needs PostgreSQL running and uses the login in .env.
const assert = require('node:assert/strict');
const { promisify } = require('node:util');
const { spawn, execFile, execFileSync } = require('node:child_process');
const fs = require('node:fs');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');
const { Client } = require('pg');
const { ensureEnvFile } = require('../config/env');

ensureEnvFile();
const ROOT = path.join(__dirname, '..');
const DB_NAME = `go_delivery_test_${process.pid}`;
// Test files run at the same time, so each process gets its own ports, below the ones
// the system hands out for ordinary connections (from 32768)
const PORT = 20000 + (process.pid % 4000) * 3;
const CHAPA_PORT = PORT + 1;
const API = `http://localhost:${PORT}/api`;
const PASSWORD = 'Test1234';
const UPLOAD_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'go-delivery-uploads-'));
process.env.UPLOAD_DIR = UPLOAD_DIR; // for code the tests call directly
const env = {
  ...process.env,
  DB_NAME,
  PORT,
  NODE_ENV: 'production', // stricter than development, and what users get
  UPLOAD_DIR,
  IMAGE_STORE: 'database',
  CHAPA_URL: `http://localhost:${CHAPA_PORT}/v1`,
  CHAPA_AUTH: 'test-key',
  EXPO_PUSH_URL: `http://localhost:${CHAPA_PORT}/push`,
  EXPO_ACCESS_TOKEN: '',
  CHAPA_WEBHOOK_SECRET: '',
  ANTHROPIC_API_KEY: 'test-key',
  ANTHROPIC_BASE_URL: `http://localhost:${CHAPA_PORT}`, // a stand-in: tests never reach the real service
  AI_DAILY_QUESTIONS: '8',
  WEB_URL: 'https://shop.test/',
  ENABLE_SAAS: 'true', // off by default, but its rules are still checked
  NO_PROXY: 'localhost',
  no_proxy: 'localhost',
};

// Notifications the server sent. Tokens in `removed` answer as phones without the app.
const push = { sent: [], removed: new Set() };
const chapa = { transactions: new Map(), refunds: new Map(), refundAnswer: 200 }; // reference -> { amount, status, ... }
// The stand-in for Claude. `answer` gets each request and returns the content of the reply, or a status that fails.
const ai = { requests: [], answer: () => ({ status: 500 }) };
let server, chapaServer, log = '';
const serverLog = () => log;
const users = {};
let restaurant, otherRestaurant, items;

const adminDb = async (sql) => {
  const client = new Client({
    host: env.DB_HOST, port: env.DB_PORT, user: env.DB_USER, password: env.DB_PASSWORD, database: 'postgres',
  });
  await client.connect();
  await client.query(sql).finally(() => client.end());
};

/** Asks the test database directly */
const sql = async (text) => {
  const client = new Client({ host: env.DB_HOST, port: env.DB_PORT, user: env.DB_USER, password: env.DB_PASSWORD, database: DB_NAME,
    options: `-c TimeZone=${env.APP_TIMEZONE || 'Africa/Addis_Ababa'}` }); // the same "today" as the server, also just after midnight
  await client.connect();
  return (await client.query(text).finally(() => client.end())).rows;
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

// An order the rider has already handed over
const deliveredOrder = async () => {
  const order = await confirmedOrder();
  assert.equal((await call('PUT', `/riders/accept-order/${order.order_id}`, { as: 'rider' })).status, 200);
  assert.equal((await call('PUT', `/riders/picked-up/${order.order_id}`, { as: 'rider' })).status, 200);
  assert.equal((await call('PUT', `/riders/mark-delivered/${order.order_id}`, { as: 'rider' })).status, 200);
  return order;
};

const start = async () => {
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
      if (req.url.startsWith('/v1/messages')) {
        const request = JSON.parse(body);
        ai.requests.push(request);
        const { status = 200, content = [], stop_reason = 'end_turn' } = ai.answer(request, ai.requests.length);
        if (status !== 200) return reply(status, { type: 'error', error: { type: 'api_error', message: 'stand-in' } });
        return reply(200, { id: 'msg_test', type: 'message', role: 'assistant', model: request.model, content, stop_reason, stop_sequence: null, usage: { input_tokens: 100, output_tokens: 20 } });
      }
      if (req.url === '/push') {
        const messages = JSON.parse(body);
        push.sent.push(...messages);
        return reply(200, { data: messages.map(({ to }) => (push.removed.has(to) ? { status: 'error', message: 'gone', details: { error: 'DeviceNotRegistered' } } : { status: 'ok', id: 'x' })) });
      }
      const [, kind, id, verify] = /^\/v1\/(refund)\/([^/]+)(\/verify)?$/.exec(req.url) || [];
      if (kind && verify) return reply(200, { status: 'success', data: { ref_id: id, status: chapa.refunds.get(id).status } });
      if (kind) {
        if (chapa.refundAnswer !== 200) return reply(chapa.refundAnswer, { status: 'failed', message: 'Not enough balance' });
        const ref_id = `REFUND-${chapa.refunds.size + 1}`;
        chapa.refunds.set(ref_id, { of: id, ...JSON.parse(body), status: 'initiated' });
        return reply(200, { status: 'success', data: { ref_id } });
      }
      const transaction = chapa.transactions.get(req.url.split('/').pop());
      return transaction ? reply(200, { status: 'success', data: transaction }) : reply(404, { status: 'failed' });
    });
  }).listen(CHAPA_PORT);

  execFileSync(process.execPath, ['setup-db.js'], { cwd: ROOT, env, stdio: 'pipe' });
  execFileSync(process.execPath, ['seed-dev.js'], { cwd: ROOT, env: { ...env, NODE_ENV: 'test' }, stdio: 'pipe' });
  // Tests also run at night
  await sql("UPDATE Restaurants SET opening_hours = '\"Mon-Sun 00:00-24:00\"'");
  // Tests that need options add their own
  await sql("UPDATE MenuItems SET options = '[]'");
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
  return { restaurant, otherRestaurant, items };
};

const stop = async () => {
  chapaServer.close();
  if (server) {
    server.kill();
    await new Promise((resolve) => { server.once('exit', resolve); });
  }
  fs.rmSync(UPLOAD_DIR, { recursive: true, force: true });
  await adminDb(`DROP DATABASE IF EXISTS "${DB_NAME}"`);
};

/** Runs a job of the server's timer now, against the same database */
const runJob = (name) => promisify(execFile)(process.execPath, ['-e', `require('./services/payments').${name}().then(() => process.exit(0), (e) => { console.error(e); process.exit(1); })`], { cwd: ROOT, env });

module.exports = {
  runJob,
  ai, sql, start, stop, call, login, register, placeOrder, confirmedOrder, deliveredOrder, users, chapa, push, serverLog, env, API, ROOT, PASSWORD };
