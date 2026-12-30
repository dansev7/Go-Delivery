// Money that arrives late, twice or for an order that is gone
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { start, stop, call, placeOrder, deliveredOrder, runJob, chapa, sql, users } = require('./helpers');

before(start);
after(stop);

const pay = async (id) => (await call('POST', '/chapa/initiate-payment', { as: 'customer', body: { order_id: id } }));
const attempts = (id) => sql(`SELECT * FROM Payments WHERE order_id = ${id} ORDER BY created_at`);
const arrives = (reference) => Object.assign(chapa.transactions.get(reference), { status: 'success', reference: `AP-${reference}` });
const callback = (reference) => call('POST', '/chapa/webhook', { body: { tx_ref: reference } });
const one = async (id) => (await sql(`SELECT * FROM Orders WHERE order_id = ${id}`))[0];

test('an order cannot be deleted once a payment was started, and late money becomes a refund', async () => {
  const { order_id } = await placeOrder();
  await pay(order_id);
  assert.equal((await call('DELETE', `/orders/${order_id}`, { as: 'manager1' })).status, 409);
  await call('PUT', `/orders/${order_id}/cancel`, { as: 'customer' });
  const [{ reference }] = await attempts(order_id);
  arrives(reference);
  await callback(reference);
  const [found] = (await call('GET', `/admin/orders?search=${order_id}`, { as: 'admin' })).data;
  assert.deepEqual([found.order_status, found.payment_status, found.problem], ['cancelled', 'paid', 'refund']);
});

test('after paying, the website comes back to the order and the phone app does not', async () => {
  const { order_id } = await placeOrder();
  await pay(order_id);
  await call('POST', '/chapa/initiate-payment', { as: 'customer', body: { order_id, from: 'web' } });
  const [phone, web] = [...chapa.transactions.values()].slice(-2).map((t) => t.return_url);
  assert.match(phone, /\/chapa\/payment-success$/);
  assert.equal(web, `https://shop.test/orders/${order_id}?paid=1`);
});

test('an earlier attempt that did go through pays the order', async () => {
  const { order_id } = await placeOrder();
  await pay(order_id);
  const [{ reference: first }] = await attempts(order_id);
  await pay(order_id); // the customer thought it failed
  arrives(first);
  assert.equal((await call('GET', `/chapa/verify-payment/${order_id}`, { as: 'customer' })).data.payment_status, 'paid');
  assert.equal((await one(order_id)).payment_ref, first, 'a refund uses the payment that arrived');
  assert.equal((await pay(order_id)).data.paymentStatus, 'paid', 'no third page');
});

test('a second payment is noticed and goes back, while the order stays paid', async () => {
  const { order_id } = await placeOrder();
  await pay(order_id);
  await pay(order_id);
  const [a, b] = await attempts(order_id);
  arrives(a.reference); arrives(b.reference);
  await Promise.all([callback(a.reference), callback(b.reference), callback(a.reference)]);
  assert.deepEqual((await attempts(order_id)).map((p) => p.status).sort(), ['extra', 'paid']);
  const listed = async () => (await call('GET', '/admin/money', { as: 'admin' })).data.paid_twice.filter((p) => p.order_id === order_id);
  const [extra] = await listed();
  assert.equal(extra.amount, (await one(order_id)).total_price);
  const refund = (as) => call('POST', `/admin/payments/${extra.reference}/refund`, { as });
  assert.equal((await refund('manager1')).status, 403);
  assert.deepEqual((await Promise.all([refund('admin'), refund('admin')])).map((r) => r.status).sort(), [200, 409]);
  assert.equal((await call('POST', `/admin/payments/${(await one(order_id)).payment_ref}/refund`, { as: 'admin' })).status, 409, 'not the real payment');
  [...chapa.refunds.values()].at(-1).status = 'refunded';
  await callback(extra.reference);
  assert.deepEqual(await listed(), []);
  assert.equal((await one(order_id)).payment_status, 'paid');
});

test('an old unpaid order cannot be paid any more and is cancelled', async () => {
  const { order_id } = await placeOrder();
  await sql(`UPDATE Orders SET order_time = LOCALTIMESTAMP - INTERVAL '2 hours' WHERE order_id = ${order_id}`);
  const late = await pay(order_id);
  assert.equal(late.status, 409);
  assert.match(late.data.message, /order again/);

  // Somebody else is on Chapa's page right now, and a third order is new
  const paying = await placeOrder();
  await pay(paying.order_id);
  await sql(`UPDATE Orders SET order_time = LOCALTIMESTAMP - INTERVAL '2 hours' WHERE order_id = ${paying.order_id}`);
  const fresh = await placeOrder();
  await runJob('cancelUnpaid');
  assert.deepEqual([(await one(order_id)).order_status, (await one(order_id)).cancel_reason], ['cancelled', 'Not paid in time']);
  assert.equal((await one(paying.order_id)).order_status, 'pending');
  assert.equal((await one(fresh.order_id)).order_status, 'pending');
});

test('the price the customer saw is the price, or nothing is ordered', async () => {
  const { food_price, restaurant_id } = await one((await placeOrder()).order_id);
  const items = (await call('GET', `/menu-items/restaurant/${restaurant_id}`, { as: 'customer' })).data;
  const send = (total) => call('POST', `/orders/${restaurant_id}`, { as: 'customer', body: { items: [{ menu_item_id: items[0].menu_item_id, quantity: 1 }], deliveryAddress: 'Bole', total } });
  assert.ok(food_price);
  const wrong = await send('1.00');
  assert.equal(wrong.status, 400);
  assert.match(wrong.data.message, /price has changed/);
  assert.equal((await send(items[0].price)).status, 201);
});

test('a rider who leaves keeps their deliveries in the books', async () => {
  const { order_id } = await deliveredOrder();
  assert.equal((await call('DELETE', `/riders/${users.rider.id}`, { as: 'admin' })).status, 200);
  assert.equal((await one(order_id)).rider_id, users.rider.id);
  assert.ok(!(await call('GET', '/riders/all-riders', { as: 'admin' })).data.some((r) => r.rider_id === users.rider.id));
  assert.equal((await call('POST', '/users/login', { body: { email: 'rider@godelivery.test', password: 'Test1234' } })).status, 401);
});

test('a payment is found even when nobody tells us about it', async () => {
  const { order_id } = await placeOrder();
  await pay(order_id);
  const [{ reference }] = await attempts(order_id);
  arrives(reference);
  await sql(`UPDATE Payments SET created_at = created_at - INTERVAL '10 minutes' WHERE reference = '${reference}'`);
  await runJob('followPayments');
  assert.equal((await one(order_id)).payment_status, 'paid');
});

test('a server of the version before can still take orders during an update', async () => {
  const { customer_id, restaurant_id } = await one((await placeOrder()).order_id);
  const [old] = await sql(`INSERT INTO Orders (customer_id, restaurant_id, total_price, delivery_address) VALUES (${customer_id}, ${restaurant_id}, 200, 'Bole') RETURNING *`);
  assert.deepEqual([old.food_price, old.payment_method, old.placed], ['200.00', 'chapa', false]);
});
