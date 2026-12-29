// Money goes back in full, once, and only when it should
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { start, stop, call, placeOrder, chapa, push, sql } = require('./helpers');

before(start);
after(stop);

const PHONE = 'ExponentPushToken[customer-phone-9]';
const refund = (id, as = 'admin') => call('POST', `/admin/orders/${id}/refund`, { as });
const cancel = (id) => call('PUT', `/orders/${id}/status`, { as: 'manager1', body: { order_status: 'cancelled' } });
const find = async (id) => (await call('GET', `/admin/orders?search=${id}`, { as: 'admin' })).data[0];
// Paid through the stand-in for Chapa, like a customer does
const paidOrder = async () => {
  const { order_id } = await placeOrder();
  await call('POST', '/chapa/initiate-payment', { as: 'customer', body: { order_id } });
  const [{ payment_ref }] = await sql(`SELECT payment_ref FROM Orders WHERE order_id = ${order_id}`);
  Object.assign(chapa.transactions.get(payment_ref), { status: 'success', reference: `AP${order_id}` });
  assert.equal((await call('GET', `/chapa/verify-payment/${order_id}`, { as: 'customer' })).data.payment_status, 'paid');
  return { order_id, payment_ref };
};
const refundsOf = (id) => [...chapa.refunds.values()].filter((r) => r.of === `AP${id}`);
const chapaSays = async ({ order_id, payment_ref }, status) => {
  refundsOf(order_id).at(-1).status = status;
  assert.equal((await call('POST', '/chapa/webhook', { body: { event: 'charge.refunded', tx_ref: payment_ref } })).status, 200);
};

test('a cancelled order is refunded in full, once, and counts as refunded when Chapa confirms', async () => {
  await call('PUT', '/users/push-token', { as: 'customer', body: { token: PHONE } });
  const order = await paidOrder();
  assert.equal((await refund(order.order_id)).status, 409, 'not cancelled yet');
  await cancel(order.order_id);
  assert.equal((await find(order.order_id)).problem, 'refund');

  const answers = await Promise.all([1, 2, 3, 4, 5].map(() => refund(order.order_id)));
  assert.deepEqual(answers.map((a) => a.status).sort(), [200, 409, 409, 409, 409]);
  const [sent, ...others] = refundsOf(order.order_id);
  assert.equal(others.length, 0);
  assert.equal(sent.amount, undefined, 'no amount means everything');

  let now = await find(order.order_id);
  assert.deepEqual([now.payment_status, now.refund_status, now.problem], ['paid', 'initiated', null]);
  push.sent.length = 0;
  await chapaSays(order, 'refunded');
  await chapaSays(order, 'refunded');
  now = await find(order.order_id);
  assert.deepEqual([now.payment_status, now.refund_status, now.problem], ['refunded', 'refunded', null]);
  assert.deepEqual(push.sent.map((m) => m.title), ['Your money is back']);
  assert.equal((await refund(order.order_id)).status, 409);
});

test('a refund that Chapa refuses or that fails can be tried again', async () => {
  const order = await paidOrder();
  await cancel(order.order_id);
  chapa.refundAnswer = 400;
  const refused = await refund(order.order_id);
  assert.equal(refused.status, 409);
  assert.match(refused.data.message, /Not enough balance/);
  chapa.refundAnswer = 200;
  assert.equal((await refund(order.order_id)).status, 200);
  await chapaSays(order, 'reversed');
  assert.deepEqual([(await find(order.order_id)).payment_status, (await find(order.order_id)).problem], ['paid', 'refund']);
  assert.equal((await refund(order.order_id)).status, 200);
});

test('after an unclear answer nothing is sent a second time', async () => {
  const order = await paidOrder();
  await cancel(order.order_id);
  chapa.refundAnswer = 502;
  assert.match((await refund(order.order_id)).data.message, /Chapa dashboard/);
  chapa.refundAnswer = 200;
  assert.equal((await refund(order.order_id)).status, 409);
  assert.equal(refundsOf(order.order_id).length, 0);
  assert.equal((await find(order.order_id)).problem, 'refund', 'stays on the list');
});

test('only the office can refund, and only money that came through Chapa', async () => {
  const order = await paidOrder();
  await cancel(order.order_id);
  for (const as of ['customer', 'manager1', 'rider']) assert.equal((await refund(order.order_id, as)).status, 403, as);
  const cash = await placeOrder();
  await call('PUT', `/orders/${cash.order_id}/payment-status`, { as: 'admin', body: { payment_status: 'paid' } });
  await cancel(cash.order_id);
  assert.match((await refund(cash.order_id)).data.message, /not paid through Chapa/);
});

test('a closed restaurant takes no orders and no payments', async () => {
  const waiting = await placeOrder();
  const hour = Number(new Date().toLocaleString('en-GB', { timeZone: 'Africa/Addis_Ababa', hour: '2-digit', hour12: false })) % 24;
  const at = (h) => `${String((hour + h + 24) % 24).padStart(2, '0')}:00`;
  const hours = (from, to) => sql(`UPDATE Restaurants SET opening_hours = '"Mon-Sun ${at(from)}-${at(to)}"'`);
  await hours(2, 5);
  await assert.rejects(placeOrder());
  const pay = () => call('POST', '/chapa/initiate-payment', { as: 'customer', body: { order_id: waiting.order_id } });
  const closed = await pay();
  assert.equal(closed.status, 409);
  assert.match(closed.data.message, /closed/);
  await hours(-1, 2);
  await placeOrder();
  assert.equal((await pay()).status, 200);
});
