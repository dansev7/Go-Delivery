// Open pages hear about changes at once, and only about their own
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { start, stop, call, users, API, placeOrder, confirmedOrder } = require('./helpers');

before(start);
after(stop);

/** Listens as somebody and collects the numbers of the orders */
const listen = async (as) => {
  const control = new AbortController();
  const res = await fetch(`${API}/live`, { headers: { Authorization: `Bearer ${users[as].token}` }, signal: control.signal });
  const heard = [];
  (async () => {
    let text = '';
    for await (const chunk of res.body) {
      text += Buffer.from(chunk).toString();
      heard.splice(0, heard.length, ...[...text.matchAll(/data: (.+)\n/g)].map((m) => JSON.parse(m[1])));
    }
  })().catch(() => {});
  return { heard, res, close: () => control.abort() };
};
const wait = (ms = 120) => new Promise((resolve) => { setTimeout(resolve, ms); });

test('customer, kitchen, rider and office hear about an order, others do not', async () => {
  const lines = Object.fromEntries(await Promise.all(['customer', 'other', 'manager1', 'manager2', 'rider', 'admin'].map(async (as) => [as, await listen(as)])));
  const { order_id } = await confirmedOrder();
  await wait();
  const about = (as) => lines[as].heard.filter((h) => h.order_id === order_id).length;
  for (const as of ['customer', 'manager1', 'admin']) assert.ok(about(as) >= 2, as);
  for (const as of ['other', 'manager2', 'rider']) assert.equal(about(as), 0, as);
  await call('PUT', `/riders/accept-order/${order_id}`, { as: 'rider' });
  await wait();
  assert.equal(about('rider'), 1);
  assert.deepEqual(Object.keys(lines.customer.heard[0]), ['order_id'], 'only the number is sent');
  for (const line of Object.values(lines)) line.close();
});

test('nobody listens without signing in, and a closed page is forgotten', async () => {
  assert.equal((await fetch(`${API}/live`)).status, 401);
  const line = await listen('customer');
  assert.match(line.res.headers.get('content-type'), /event-stream/);
  line.close();
  await wait();
  assert.ok((await placeOrder()).order_id, 'the server goes on');
});
