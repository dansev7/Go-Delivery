// How the backend copes with a busy evening. Fills a temporary database with a year
// of orders, then lets many people use the apps at once. Your own data is not touched.
//
//   node scripts/load-test.mjs              needs PostgreSQL running, like the tests
import { execFileSync, spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const backend = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'apps', 'api');
const require = createRequire(path.join(backend, 'server.js'));
require('./config/env').ensureEnvFile();
const { Client } = require('pg');
const jwt = require('jsonwebtoken');

const DB_NAME = `go_delivery_load_${process.pid}`;
const PORT = 5990;
const PEOPLE = 100; // asking at the same moment
const SECONDS = 2; // for each kind of request
const env = { ...process.env, DB_NAME, PORT, NODE_ENV: 'production', ENABLE_SAAS: 'false' };
const connect = async (database) => {
  const db = new Client({ host: env.DB_HOST, port: env.DB_PORT, user: env.DB_USER, password: env.DB_PASSWORD, database });
  db.on('error', () => {}); // the temporary database is dropped at the end
  await db.connect();
  return db;
};

const FILL = `
  INSERT INTO Users (name, email, password, role, phone_number) SELECT 'Customer ' || n, 'c' || n || '@load.test', 'x', 'customer', '0911' || n FROM GENERATE_SERIES(1, 20000) n;
  INSERT INTO Users (name, email, password, role) SELECT 'Manager ' || n, 'm' || n || '@load.test', 'x', 'restaurant_manager' FROM GENERATE_SERIES(1, 150) n;
  INSERT INTO Users (name, email, password, role) SELECT 'Rider ' || n, 'r' || n || '@load.test', 'x', 'rider' FROM GENERATE_SERIES(1, 200) n;
  INSERT INTO Riders (rider_id, status, vehicle_type) SELECT user_id, 'available', 'motorcycle' FROM Users WHERE email LIKE 'r%@load.test';
  INSERT INTO Restaurants (name, location, manager_id, category, average_delivery_time, opening_hours)
    SELECT 'Place ' || user_id, 'Addis Ababa', user_id, 'Pizza', 35, '"Mon-Sun 00:00-23:59"' FROM Users WHERE email LIKE 'm%@load.test';
  INSERT INTO MenuItems (name, price, restaurant_id, category) SELECT 'Dish ' || n, 100 + n * 10, r.restaurant_id, 'Main'
    FROM Restaurants r, GENERATE_SERIES(1, 25) n WHERE r.name LIKE 'Place %';
  ALTER TABLE Orders DISABLE TRIGGER record_order_times;
  INSERT INTO Orders (customer_id, restaurant_id, rider_id, total_price, food_price, delivery_fee, order_status, payment_status, delivery_address, order_time, updated_at, paid_at, promised_at, confirmed_at, picked_up_at, delivery_time)
    SELECT c.ids[1 + n % 20000], r.ids[1 + (n * 7) % 150], CASE WHEN n > 40 THEN d.ids[1 + (n * 3) % 200] END, 300 + n % 900, 300 + n % 900, 25,
      CASE WHEN n <= 40 THEN 'confirmed' WHEN n <= 100 THEN 'on_the_way' WHEN n % 30 = 0 THEN 'cancelled' ELSE 'delivered' END,
      CASE WHEN n > 100 AND n % 30 = 0 THEN 'refunded' ELSE 'paid' END, 'Bole Road, house ' || n, t, t, t, t + INTERVAL '35 min', t + INTERVAL '2 min', t + INTERVAL '15 min', CASE WHEN n > 100 THEN t + INTERVAL '30 min' END
    FROM (SELECT n, LOCALTIMESTAMP - (CASE WHEN n <= 100 THEN n * INTERVAL '5 seconds' ELSE n * INTERVAL '157 seconds' END) AS t FROM GENERATE_SERIES(200000, 1, -1) n) o,
      (SELECT ARRAY_AGG(user_id) ids FROM Users WHERE email LIKE 'c%@load.test') c,
      (SELECT ARRAY_AGG(restaurant_id) ids FROM Restaurants WHERE name LIKE 'Place %') r,
      (SELECT ARRAY_AGG(rider_id) ids FROM Riders JOIN Users ON user_id = rider_id WHERE email LIKE 'r%@load.test') d;
  ALTER TABLE Orders ENABLE TRIGGER record_order_times;
  INSERT INTO OrderItems (order_id, menu_item_id, quantity, price)
    SELECT o.order_id, m.first + (o.order_id * k) % 25, 1 + k % 2, 200 FROM Orders o
    JOIN (SELECT restaurant_id, MIN(menu_item_id) AS first FROM MenuItems GROUP BY 1) m USING (restaurant_id), GENERATE_SERIES(1, 2) k;
  ALTER TABLE RatingsAndReviews DISABLE TRIGGER on_review_change;
  INSERT INTO RatingsAndReviews (menu_item_id, customer_id, restaurant_id, rating, review_text)
    SELECT oi.menu_item_id, o.customer_id, o.restaurant_id, 1 + o.order_id % 5, 'Good' FROM Orders o JOIN OrderItems oi USING (order_id) WHERE o.order_id % 7 = 0;
  ALTER TABLE RatingsAndReviews ENABLE TRIGGER on_review_change;
  VACUUM ANALYZE;`;

const agent = new http.Agent({ keepAlive: true, maxSockets: PEOPLE });
const ask = (url, token) => new Promise((resolve, reject) => {
  const started = performance.now();
  http.get({ port: PORT, path: `/api${url}`, agent, headers: { Authorization: `Bearer ${token}`, 'Accept-Encoding': 'gzip' } }, (res) => {
    let bytes = 0;
    res.on('data', (chunk) => { bytes += chunk.length; }).on('end', () => resolve({ ms: performance.now() - started, bytes, ok: res.statusCode === 200 })).on('error', reject);
  }).on('error', reject);
});
const load = async (name, urlFor, people) => {
  const answers = [];
  const until = performance.now() + SECONDS * 1000;
  let next = 0;
  await Promise.all(Array.from({ length: PEOPLE }, async () => {
    while (performance.now() < until) {
      const person = people[next++ % people.length];
      answers.push(await ask(urlFor(person), person.token));
    }
  }));
  const times = answers.map((a) => a.ms).sort((a, b) => a - b);
  const at = (share) => Math.round(times[Math.floor(times.length * share)]);
  return { request: name, 'per second': Math.round(answers.length / SECONDS), 'half within ms': at(0.5), '95% within ms': at(0.95), KB: +(answers.reduce((sum, a) => sum + a.bytes, 0) / answers.length / 1024).toFixed(1), failed: answers.filter((a) => !a.ok).length };
};

const admin = await connect('postgres');
await admin.query(`CREATE DATABASE "${DB_NAME}"`);
let server;
try {
  execFileSync(process.execPath, ['setup-db.js'], { cwd: backend, env, stdio: 'pipe' });
  const db = await connect(DB_NAME);
  for (const statement of FILL.split(/;\n/)) await db.query(statement);
  await db.query(`INSERT INTO Users (name, email, password, role, is_platform_admin)
    SELECT 'Office ' || n, 'office' || n || '@load.test', 'x', 'admin', true FROM GENERATE_SERIES(1, 100) n`); // one person may ask 300 times a minute
  const { rows } = await db.query(`SELECT u.user_id, u.role, r.restaurant_id FROM Users u LEFT JOIN Restaurants r ON r.manager_id = u.user_id
    WHERE u.email LIKE '%@load.test' AND (u.role <> 'customer' OR u.user_id % 20 = 0)`);
  await db.end();
  const signed = rows.map((u) => ({ ...u, token: jwt.sign({ userId: u.user_id, role: u.role }, env.JWT_SECRET, { expiresIn: '1h' }) }));
  const are = (role) => signed.filter((u) => u.role === role);

  let log = '';
  server = spawn(process.execPath, ['server.js'], { cwd: backend, env });
  server.stderr.on('data', (chunk) => { log += chunk; });
  for (let i = 0; i < 50; i++) { try { await fetch(`http://localhost:${PORT}/health`); break; } catch { await new Promise((r) => { setTimeout(r, 100); }); } }

  const results = [
    await load('customer: my profile', () => '/users/profile', are('customer')),
    await load('customer: restaurants', () => '/restaurants', are('customer')),
    await load('customer: my orders', () => '/orders/customer/orders', are('customer')),
    await load('visitor: all restaurants', () => '/public/restaurants', are('customer')),
    await load('visitor: search by price', () => `/public/search?q=${encodeURIComponent('under 300 birr')}`, are('customer')),
    await load('visitor: search in words', () => `/public/search?q=${encodeURIComponent('pizza place under 300 birr')}`, are('customer')),
    await load('customer: dishes for you', () => '/customers/suggestions', are('customer')),
    await load('customer: own habits', () => '/customers/insights', are('customer')),
    await load('rider: deliveries waiting', () => '/riders/available-orders', are('rider')),
    await load('rider: my history', () => '/riders/delivered-orders', are('rider')),
    await load('rider: earnings', (u) => `/earnings/${u.user_id}`, are('rider')),
    await load('kitchen: live orders', (u) => `/orders/restaurant/${u.restaurant_id}?active=true`, are('restaurant_manager')),
    await load('kitchen: sales, 30 days', () => '/restaurants/sales?days=30', are('restaurant_manager')),
    await load('kitchen: insights, 30 days', () => '/restaurants/insights?days=30', are('restaurant_manager')),
    await load('kitchen: menu', (u) => `/menu-items/restaurants/${u.restaurant_id}`, are('restaurant_manager')),
    await load('kitchen: reviews', (u) => `/reviews?restaurant_id=${u.restaurant_id}`, are('restaurant_manager')),
    await load('office: overview, 30 days', () => '/admin/overview?days=30', are('admin')),
    await load('office: insights, 30 days', () => '/admin/insights?days=30', are('admin')),
    await load('office: money, 30 days', () => '/admin/money?days=30', are('admin')),
    await load('office: orders that need you', () => '/admin/orders?state=problem', are('admin')),
  ];
  console.table(results);
  if (log) console.log('Server log:\n', log.slice(0, 1500));
  if (results.some((r) => r.failed)) process.exitCode = 1;
} finally {
  server?.kill();
  agent.destroy();
  await new Promise((r) => { setTimeout(r, 500); });
  await admin.query(`DROP DATABASE IF EXISTS "${DB_NAME}" WITH (FORCE)`);
  await admin.end();
}
