// End-to-end check of a running backend, using the paths and payloads the four
// apps send. Needs the accounts from "npm run seed". Creates one test order.
// Usage: node scripts/smoke-test.mjs [http://localhost:5000]
const BASE = (process.argv[2] || 'http://localhost:5000').replace(/\/$/, '');
const API = `${BASE}/api`;
let failed = 0;

async function call(method, url, { token, body } = {}) {
  const res = await fetch(url, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token && { Authorization: token }) },
    body: body && JSON.stringify(body),
  });
  return { status: res.status, data: await res.json().catch(() => null) };
}

async function check(label, fn) {
  try {
    const detail = await fn();
    console.log(`PASS  ${label}${detail ? `  (${detail})` : ''}`);
  } catch (error) {
    failed += 1;
    console.log(`FAIL  ${label}  -> ${error.message}`);
  }
}

function expect(condition, res) {
  if (!condition) throw new Error(`HTTP ${res.status} ${JSON.stringify(res.data)?.slice(0, 200)}`);
}

const session = {};
const login = (role) => check(`login: ${role}`, async () => {
  const res = await call('POST', `${API}/users/login`, { body: { email: `${role}@godelivery.test`, password: 'Test1234' } });
  expect(res.status === 200 && res.data.token && res.data.user, res);
  session[role] = { token: res.data.token, id: res.data.user.user_id };
});

await check('backend health', async () => {
  const res = await call('GET', `${BASE}/health`);
  expect(res.status === 200, res);
});
for (const role of ['admin', 'manager1', 'customer', 'rider']) await login(role);
if (failed) {
  console.log('\nCannot continue: is the backend running, and did you run "npm run seed"?');
  process.exit(1);
}

const as = (role) => session[role].token;
let restaurant, items, orderId;

await check('admin: overview', async () => {
  const res = await call('GET', `${API}/admin/overview`, { token: as('admin') });
  expect(res.status === 200 && res.data.days.length === 7, res);
  return `${res.data.orders} orders, ${res.data.problems} need attention`;
});
await check('admin: user list', async () => {
  const res = await call('GET', `${API}/admin/users`, { token: as('admin') });
  expect(res.status === 200 && res.data.data.users.length > 0, res);
  return `${res.data.data.users.length} users`;
});
await check('admin: rider list', async () => {
  const res = await call('GET', `${API}/riders/all-riders`, { token: as('admin') });
  expect(res.status === 200 && res.data.some((r) => r.rider_id === session.rider.id), res);
});
await check('manager: own restaurant', async () => {
  const res = await call('GET', `${API}/restaurants`, { token: as('manager1') });
  expect(res.status === 200 && res.data.length === 1, res);
  [restaurant] = res.data;
  return restaurant.name;
});
await check('manager: menu', async () => {
  const res = await call('GET', `${API}/menu-items/restaurants/${restaurant.restaurant_id}`, { token: as('manager1') });
  expect(res.status === 200 && res.data.length > 0, res);
});
await check('customer: categories and restaurants', async () => {
  const c = await call('GET', `${API}/categories`, { token: as('customer') });
  expect(c.status === 200 && c.data.length > 0, c);
  const r = await call('GET', `${API}/restaurants`, { token: as('customer') });
  expect(r.status === 200 && r.data.length > 0, r);
  return `${c.data.length} categories, ${r.data.length} restaurants`;
});
await check('customer: menu', async () => {
  const res = await call('GET', `${API}/menu-items/restaurant/${restaurant.restaurant_id}`, { token: as('customer') });
  expect(res.status === 200 && res.data.length > 0, res);
  items = res.data;
});
// The check also has to work at night, so the restaurant is open for a moment
const setHours = (opening_hours) => call('PUT', `${API}/restaurants/${restaurant.manager_id}`, { token: as('manager1'), body: { opening_hours } });
await check('manager: change opening hours', async () => {
  const res = await setHours('Mon-Sun 00:00-24:00');
  expect(res.status === 200, res);
});
await check('customer: place order', async () => {
  const res = await call('POST', `${API}/orders/${restaurant.restaurant_id}`, {
    token: as('customer'),
    body: {
      // A dish may ask for a size: take the first choice of what must be chosen
      items: items.map((i) => ({ menu_item_id: i.menu_item_id, quantity: 1, choices: i.options.filter((g) => g.required).map((g) => g.choices[0].id) })),
      deliveryAddress: 'TEST order, Bole',
    },
  });
  expect(res.status === 201, res);
  orderId = res.data.order_id;
  return `order ${orderId}, ${items.length} items`;
});
await check('admin: records the payment', async () => {
  // Chapa rejects .test email addresses, so the test order is marked paid by hand
  const res = await call('PUT', `${API}/orders/${orderId}/payment-status`, { token: as('admin'), body: { payment_status: 'paid' } });
  expect(res.status === 200 && res.data.payment_status === 'paid', res);
});
await check('manager: sees and confirms the order', async () => {
  const list = await call('GET', `${API}/orders/restaurant/${restaurant.restaurant_id}`, { token: as('manager1') });
  expect(list.data.some((o) => o.order_id === orderId), list);
  const res = await call('PUT', `${API}/orders/${orderId}/status`, { token: as('manager1'), body: { order_status: 'confirmed' } });
  expect(res.status === 200 && res.data.order_status === 'confirmed', res);
});
await check('rider: sees and accepts the order', async () => {
  const list = await call('GET', `${API}/riders/available-orders`, { token: as('rider') });
  expect(list.status === 200 && list.data.some((o) => o.order_id === orderId), list);
  const res = await call('PUT', `${API}/riders/accept-order/${orderId}`, { token: as('rider'), body: {} });
  expect(res.status === 200, res);
  const mine = await call('GET', `${API}/riders/accepted-orders`, { token: as('rider') });
  expect(mine.data.some((o) => o.order_id === orderId), mine);
});
await check('rider: picks the order up', async () => {
  const res = await call('PUT', `${API}/riders/picked-up/${orderId}`, { token: as('rider') });
  expect(res.status === 200 && res.data.order_status === 'on_the_way', res);
});
await check('rider: marks it delivered', async () => {
  const res = await call('PUT', `${API}/riders/mark-delivered/${orderId}`, { token: as('rider'), body: {} });
  expect(res.status === 200, res);
  const done = await call('GET', `${API}/riders/delivered-orders`, { token: as('rider') });
  expect(done.data.some((o) => o.order_id === orderId), done);
});
await check('rider: earnings include the delivery fee', async () => {
  const res = await call('GET', `${API}/earnings/${session.rider.id}`, { token: as('rider') });
  expect(res.status === 200 && Number(res.data.today_earnings) >= 25, res);
});
await check('customer: sees the order as delivered', async () => {
  const res = await call('GET', `${API}/orders/customer/orders`, { token: as('customer') });
  expect(res.data.find((i) => i.order_id === orderId)?.order_status === 'delivered', res);
});
await check('customer: submits a review', async () => {
  const res = await call('POST', `${API}/reviews`, {
    token: as('customer'),
    body: { menu_item_id: items[0].menu_item_id, restaurant_id: restaurant.restaurant_id, rating: 5, review_text: 'TEST review' },
  });
  expect(res.status === 201, res);
});
await check('visitor: restaurants, popular dishes and a search in words', async () => {
  const [places, popular, found] = await Promise.all(['restaurants', 'popular', 'search?q=pizza'].map((path) => call('GET', `${API}/public/${path}`)));
  expect(places.status === 200 && places.data.length > 0, places);
  expect(popular.status === 200 && Array.isArray(popular.data), popular);
  expect(found.status === 200 && Array.isArray(found.data.dishes), found);
  return `${places.data.length} restaurants, ${found.data.total} pizzas`;
});
await check('customer: dishes for you, habits and the assistant', async () => {
  const [forYou, habits] = await Promise.all(['suggestions', 'insights'].map((path) => call('GET', `${API}/customers/${path}`, { token: as('customer') })));
  expect(forYou.status === 200, forYou);
  expect(habits.status === 200, habits);
  const answer = await call('POST', `${API}/assistant/food`, { token: as('customer'), body: { messages: [{ role: 'user', text: 'pizza' }] } });
  expect(answer.status === 200 && answer.data.reply && ['ai', 'built-in'].includes(answer.data.source), answer);
  return `answered by ${answer.data.source === 'ai' ? 'AI' : 'built-in rules'}`;
});
await check('manager, rider and office: insights', async () => {
  for (const [role, path] of [['manager1', 'restaurants/insights?days=7'], ['rider', 'riders/stats'], ['admin', 'admin/insights?days=7'], ['admin', 'admin/waiting']]) {
    const res = await call('GET', `${API}/${path}`, { token: as(role) });
    expect(res.status === 200, res);
  }
});
await check('live channel: open for the customer, closed for visitors', async () => {
  const stop = new AbortController();
  const res = await fetch(`${API}/live`, { headers: { Authorization: as('customer') }, signal: stop.signal });
  const first = new TextDecoder().decode((await res.body.getReader().read()).value);
  stop.abort();
  expect(res.status === 200 && first.includes('connected'), { status: res.status, data: first });
  const visitor = await call('GET', `${API}/live`);
  expect(visitor.status === 401, visitor);
});
await check('manager: opening hours as before', async () => {
  const res = await setHours(restaurant.opening_hours);
  expect(res.status === 200, res);
});
await check('security: protected route rejects a missing token', async () => {
  const res = await call('GET', `${API}/admin/orders`);
  expect(res.status === 401, res);
});

console.log(failed ? `\n${failed} check(s) failed` : '\nAll checks passed');
process.exit(failed ? 1 : 0);
