// Fills a development database with a made-up city: 8 restaurants, 60 customers, 8 riders and ten weeks of orders.
// The insights and assistants need a past to look at. Usage: npm run demo   (refuses to run in production)
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcrypt');
require('./config/env');
const { pool } = require('./config/db');
const { saveImage } = require('./utils/images');
const { readOptions } = require('./services/options');
const RESTAURANTS = require('./demo/menu');

const DAYS = 70;
const MARK = '@demo.godelivery.test';
const IMAGES = path.join(__dirname, 'demo', 'images');

// The same city every time
let state = 20261230;
const random = () => { state = (state * 1664525 + 1013904223) % 4294967296; return state / 4294967296; };
const between = (a, b) => a + random() * (b - a);
const pick = (list) => list[Math.floor(random() * list.length)];
const weighted = (list, weight) => { let r = random() * list.reduce((s, x) => s + weight(x), 0); return list.find((x) => (r -= weight(x)) <= 0) ?? list[0]; };

const FIRST = ['Abel', 'Bethlehem', 'Dawit', 'Eden', 'Feven', 'Girma', 'Hanna', 'Kaleb', 'Liya', 'Mekdes', 'Nahom', 'Rahel', 'Samuel', 'Selam', 'Tsion', 'Yared', 'Yonas', 'Zehara', 'Biruk', 'Marta'];
const LAST = ['Alemu', 'Bekele', 'Desta', 'Girma', 'Haile', 'Kebede', 'Mulugeta', 'Tadesse', 'Tesfaye', 'Wolde'];
const PLACES = [['Bole, near Edna Mall', 8.9975, 38.7860], ['Kazanchis, behind the post office', 9.0180, 38.7700], ['CMC, Michael apartments', 9.0220, 38.8400], ['Old Airport, near the school', 8.9900, 38.7380], ['Arat Kilo, by the roundabout', 9.0330, 38.7630], ['Sarbet, blue gate', 8.9990, 38.7400], ['Piassa, 3rd floor', 9.0360, 38.7530], ['Megenagna, next to the bakery', 9.0200, 38.8010]];
const PRAISE = ['Delicious and still hot. Thank you!', 'Best in the city, very tasty.', 'Fast delivery and a friendly rider.', 'Big portion, enough for two.', 'Fresh and well packed.', 'Exactly as described. Will order again.', 'Good price for this quality.'];
const COMPLAINT = ['Arrived cold after a long wait.', 'Too salty for me.', 'The sauce was missing.', 'Small portion for the price.', 'It came late and the bag had leaked.'];
const HOURS = { 7: 2, 8: 3, 9: 2, 10: 2, 11: 4, 12: 10, 13: 9, 14: 4, 15: 2, 16: 2, 17: 4, 18: 8, 19: 11, 20: 9, 21: 4 };
const WEEK = [1.15, 0.8, 0.85, 0.9, 1, 1.35, 1.4]; // from Sunday

async function main() {
  if (process.env.NODE_ENV === 'production') throw new Error('Refusing to put made-up data into production');
  const db = await pool.connect();
  const q = async (text, params) => (await db.query(text, params)).rows;
  try {
    await db.query('SET statement_timeout = 0');
    if ((await q('SELECT 1 FROM Users WHERE email LIKE $1 LIMIT 1', [`%${MARK}`])).length) { console.log('The demo city is already there'); return; }
    await db.query('BEGIN');
    const hash = await bcrypt.hash('Test1234', 10);
    const addUser = async (name, email, role, phone) => (await q('INSERT INTO Users (name, email, password, role, phone_number, email_verified) VALUES ($1, $2, $3, $4, $5, TRUE) RETURNING user_id', [name, email, hash, role, phone]))[0].user_id;
    const person = (i) => `${FIRST[i % FIRST.length]} ${LAST[(i * 7 + Math.floor(i / FIRST.length)) % LAST.length]}`;

    const customers = [];
    for (let i = 0; i < 60; i += 1) customers.push({ id: await addUser(person(i), `customer${i + 1}${MARK}`, 'customer', `09${String(20000000 + i)}`), place: PLACES[i % PLACES.length], likes: pick(RESTAURANTS).category, eager: between(0.3, 2) });
    const riders = [];
    for (let i = 0; i < 8; i += 1) { const id = await addUser(person(i + 31), `rider${i + 1}${MARK}`, 'rider', `09${String(30000000 + i)}`); await q("INSERT INTO Riders (rider_id, vehicle_type, status, location) VALUES ($1, $2, 'available', 'Addis Ababa')", [id, i % 3 ? 'motorcycle' : 'bicycle']); riders.push({ id, slow: between(0.85, 1.25) }); }

    const photo = async (name) => { const file = path.join(IMAGES, `${name}.webp`); return fs.existsSync(file) ? saveImage(fs.readFileSync(file).toString('base64')) : null; };
    for (const category of new Set(RESTAURANTS.map((r) => r.category))) {
      const first = RESTAURANTS.find((r) => r.category === category);
      const image = await photo(first.menu[0][3]) ?? await photo(first.image);
      const known = await q('UPDATE Categories SET image = $2 WHERE LOWER(name) = LOWER($1) RETURNING 1', [category, image]);
      if (!known.length) await q('INSERT INTO Categories (name, image) VALUES ($1, $2)', [category, image]);
    }
    for (const r of RESTAURANTS) {
      const manager = await addUser(`${person(r.name.length + 40)}`, `${r.key}${MARK}`, 'restaurant_manager', `09${String(40000000 + r.name.length)}`);
      const image = await photo(r.image);
      [{ restaurant_id: r.id }] = await q(
        'INSERT INTO Restaurants (name, location, phone_number, image, logo, opening_hours, average_delivery_time, manager_id, category, latitude, longitude, created_at) VALUES ($1, $2, $3, $4, $4, $5, $6, $7, $8, $9, $10, CURRENT_DATE - 90) RETURNING restaurant_id',
        [r.name, r.location, `0115${String(100000 + r.name.length * 37)}`, image, JSON.stringify(`Mon-Sun ${r.hours}`), r.minutes, manager, r.category, ...r.position]);
      r.dishes = [];
      for (const [name, price, description, file, share, trend, options = []] of r.menu) {
        const read = readOptions(options).options;
        const [{ menu_item_id: id }] = await q('INSERT INTO MenuItems (name, price, restaurant_id, description, image, category, availability_status, options, created_at) VALUES ($1, $2, $3, $4, $5, $6, TRUE, $7, CURRENT_DATE - 90) RETURNING menu_item_id', [name, price, r.id, description, await photo(file), r.category, JSON.stringify(read)]);
        r.dishes.push({ id, price, share, trend, required: read.filter((g) => g.required) });
      }
    }

    // Times are set here, so the trigger that writes "now" must rest
    await db.query('ALTER TABLE Orders DISABLE TRIGGER record_order_times');
    const FEE = 45, RIDER = 40, COMMISSION = 0.12;
    const minute = 60000;
    const now = Date.now();
    const midnight = new Date(); midnight.setHours(0, 0, 0, 0);
    let orders = 0;
    const delivered = [];
    const addOrder = async (r, at, state_ = 'delivered', reason = null, by = null) => {
      const customer = weighted(customers, (c) => c.eager * (c.likes === r.category ? 5 : 1));
      const age = (now - at) / (DAYS * 24 * 60 * minute); // 1 at the start, 0 now
      const lines = Array.from({ length: random() < 0.6 ? 1 : random() < 0.7 ? 2 : 3 }, () => weighted(r.dishes, (d) => Math.max(0, d.share * (1 + d.trend * (0.5 - age) * 2)))).filter((d, i, all) => all.indexOf(d) === i)
        .map((d) => { const options = d.required.map((g) => { const c = pick(g.choices); return { group: g.name, name: c.name, price: c.price }; }); return { d, quantity: random() < 0.8 ? 1 : 2, options, price: d.price + options.reduce((s, o) => s + o.price, 0) }; });
      const food = lines.reduce((s, l) => s + l.price * l.quantity, 0);
      const rush = [12, 13, 19, 20].includes(new Date(at).getHours()) ? 1.25 : 1;
      const accept = at + between(1, 6) * rush * minute, ready = accept + between(6, r.minutes * 0.42) * rush * minute;
      const rider = pick(riders), taken = accept + between(1, 8) * rush * minute, picked = Math.max(ready, taken) + between(0.5, 4) * minute, done = picked + between(5, 15) * rider.slow * rush * minute;
      const reached = { pending: 0, preparing: 1, ready: 2, on_the_way: 3, delivered: 4, cancelled: 0 }[state_];
      const cash = random() < 0.35;
      const time = (ms, step) => (reached >= step ? new Date(Math.min(ms, now)) : null);
      const paid = state_ === 'delivered' || !cash;
      const [{ order_id }] = await q(
        `INSERT INTO Orders (customer_id, restaurant_id, rider_id, food_price, customer_fee, total_price, delivery_fee, commission, order_status, payment_status, payment_method, delivery_address, latitude, longitude,
           order_time, updated_at, paid_at, promised_at, confirmed_at, ready_at, rider_accepted_at, picked_up_at, delivery_time, cancelled_at, cancelled_by, cancel_reason, cash_received_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $15, $16, $17, $18, $19, $20, $21, $22, $23, $24, $25, $26) RETURNING order_id`,
        [customer.id, r.id, reached >= 3 ? rider.id : null, food, FEE, food + FEE, RIDER, Math.round(food * COMMISSION * 100) / 100, state_, state_ === 'cancelled' && !cash ? 'refunded' : paid ? 'paid' : 'pending', cash ? 'cash' : 'chapa', customer.place[0], customer.place[1], customer.place[2],
          new Date(at), paid ? new Date(cash ? done : at) : null, new Date(at + r.minutes * minute), time(accept, 1), time(ready, 2), time(taken, 3), time(picked, 3), time(done, 4), state_ === 'cancelled' ? new Date(at + 5 * minute) : null, by, reason,
          cash && state_ === 'delivered' && now - at > 2 * 24 * 60 * minute ? new Date(done + 6 * 60 * minute) : null]);
      for (const l of lines) await q('INSERT INTO OrderItems (order_id, menu_item_id, quantity, price, options) VALUES ($1, $2, $3, $4, $5)', [order_id, l.d.id, l.quantity, l.price, JSON.stringify(l.options)]);
      orders += 1;
      if (state_ === 'delivered') delivered.push({ order_id, customer: customer.id, r, dish: lines[0].d.id, late: done > at + r.minutes * minute, at });
      return order_id;
    };
    const REASONS = [['restaurant', 'Too busy'], ['restaurant', 'A dish is sold out'], ['customer', null], ['office', 'No rider available']];
    for (let back = DAYS; back >= 0; back -= 1) {
      const day = new Date(midnight); day.setDate(day.getDate() - back);
      for (const r of RESTAURANTS) {
        const [open, close] = r.hours.split('-').map((h) => Number(h.split(':')[0]));
        const cut = back === 3 && r.key === 'merkato'; // a power cut, so there is something unusual to find
        const count = Math.round(r.busy * WEEK[day.getDay()] * between(0.8, 1.2) * (1 + (0.35 * (DAYS - back)) / DAYS));
        for (let i = 0; i < count; i += 1) {
          const hour = Number(weighted(Object.entries(HOURS).filter(([h]) => h >= open && h < close), ([h, w]) => (r.category === 'Breakfast' && h < 11 ? w * 5 : w))[0]);
          const at = day.getTime() + (hour * 60 + between(0, 59)) * minute;
          if (at > now - 90 * minute) continue;
          const cancelled = random() < (cut ? 0.75 : 0.035);
          const [by, why] = cut ? ['restaurant', 'Power cut'] : pick(REASONS);
          await addOrder(r, at, cancelled ? 'cancelled' : 'delivered', cancelled ? why : null, cancelled ? by : null);
        }
      }
    }
    // What is going on right now
    const LIVE = [['bella', 2, 'pending'], ['bella', 14, 'preparing'], ['bella', 22, 'ready'], ['bella', 29, 'on_the_way'], ['sheger', 3, 'pending'], ['sheger', 11, 'preparing'], ['sheger', 25, 'on_the_way'], ['merkato', 8, 'preparing'], ['merkato', 19, 'ready'], ['buna', 5, 'preparing'], ['green', 16, 'on_the_way']];
    for (const [key, ago, state_] of LIVE) await addOrder(RESTAURANTS.find((r) => r.key === key), now - ago * minute, state_);
    await db.query('ALTER TABLE Orders ENABLE TRIGGER record_order_times');

    const rated = new Set();
    for (const o of delivered.filter(() => random() < 0.11)) {
      const key = `${o.customer} ${o.dish}`;
      if (rated.has(key)) continue;
      rated.add(key);
      const unhappy = random() < (o.late ? 0.45 : 0.08);
      await q('INSERT INTO RatingsAndReviews (menu_item_id, customer_id, restaurant_id, rating, review_text, created_at) VALUES ($1, $2, $3, $4, $5, $6)', [o.dish, o.customer, o.r.id, unhappy ? pick([1, 2, 3]) : pick([4, 5, 5]), random() < 0.75 ? pick(unhappy ? COMPLAINT : PRAISE) : null, new Date(Math.min(now, o.at + 120 * minute))]);
    }
    const recent = delivered.filter((o) => now - o.at < 3 * 24 * 60 * minute && o.late);
    const HELP = [['late', 'I waited more than an hour and nobody told me why.'], ['missing', 'One drink was not in the bag.'], ['quality', 'The food was cold when it came.']];
    for (const [i, [topic, message]] of HELP.entries()) if (recent[i * 3]) await q('INSERT INTO Complaints (order_id, customer_id, topic, message, created_at) VALUES ($1, $2, $3, $4, $5)', [recent[i * 3].order_id, recent[i * 3].customer, topic, message, new Date(recent[i * 3].at + 90 * minute)]);
    await q(`INSERT INTO Applications (kind, name, email, phone_number, business, location, vehicle, message) VALUES
      ('restaurant', 'Saron Mulugeta', 'saron${MARK}', '0911555010', 'Entoto Bakery', 'Shiro Meda', NULL, 'We bake fresh bread and cakes every morning.'), ('rider', 'Natnael Desta', 'natnael${MARK}', '0911555020', NULL, 'Megenagna', 'motorcycle', 'I know the east of the city well.')
      ON CONFLICT DO NOTHING`);
    // Rules that make sense for the demo, unless somebody has already set their own
    await q(`INSERT INTO Settings (key, value) VALUES ('customer_fee', '45'), ('rider_fee', '40'), ('commission_percent', '12'), ('cash_enabled', 'true') ON CONFLICT DO NOTHING`);
    await q("INSERT INTO PromoCodes (code, percent, max_discount, min_order, per_customer) VALUES ('SELAM15', 15, 100, 300, 1) ON CONFLICT DO NOTHING");
    await db.query('COMMIT');
    await db.query('ANALYZE');
    console.log(`Made ${RESTAURANTS.length} restaurants and ${orders} orders.\nSign in with Test1234 as customer1${MARK}, rider1${MARK}, ${RESTAURANTS.map((r) => r.key).slice(0, 3).join(MARK + ', ')}${MARK}, or admin@godelivery.test`);
  } catch (error) {
    await db.query('ROLLBACK').catch(() => {});
    throw error;
  } finally {
    db.release();
    await pool.end();
  }
}

main().catch((error) => { console.error('Demo data failed:', error.message); process.exit(1); });
