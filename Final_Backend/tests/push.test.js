// Who is told what on their phone, and when
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { start, stop, call, placeOrder, confirmedOrder, push, users } = require('./helpers');

before(start);
after(stop);

const CUSTOMER = 'ExponentPushToken[customer-phone-1]';
const RIDER = 'ExponentPushToken[rider-phone-0001]';
const register = (as, token) => call('PUT', '/users/push-token', { as, body: { token } });
const setStatus = (id, order_status, as = 'manager1') => call('PUT', `/orders/${id}/status`, { as, body: { order_status } });
// Sending happens after the answer, so give it a moment
const sentTo = async (token) => {
  await new Promise((resolve) => { setTimeout(resolve, 150); });
  const titles = push.sent.filter((m) => m.to === token).map((m) => m.title);
  push.sent.length = 0;
  return titles;
};

test('only signed-in people with a real token can register a phone', async () => {
  assert.equal((await register('customer', CUSTOMER)).status, 204);
  assert.equal((await register('rider', RIDER)).status, 204);
  for (const token of ['x', '', null, { a: 1 }, 'https://evil.test']) assert.equal((await register('customer', token)).status, 400);
  assert.equal((await call('PUT', '/users/push-token', { body: { token: CUSTOMER } })).status, 401);
});

test('the customer hears about each step once', async () => {
  const { order_id } = await confirmedOrder();
  await setStatus(order_id, 'confirmed'); // again: nothing new
  assert.deepEqual(await sentTo(CUSTOMER), ['Your order is accepted']);
  await setStatus(order_id, 'preparing');
  await call('PUT', `/riders/accept-order/${order_id}`, { as: 'rider' });
  assert.deepEqual(await sentTo(CUSTOMER), []);
  await call('PUT', `/riders/picked-up/${order_id}`, { as: 'rider' });
  assert.deepEqual(await sentTo(CUSTOMER), ['Your food is on its way']);
  await call('PUT', `/riders/mark-delivered/${order_id}`, { as: 'rider' });
  assert.deepEqual(await sentTo(CUSTOMER), ['Your food is here']);
});

test('only free riders on duty hear about a new delivery', async () => {
  const first = await confirmedOrder();
  assert.deepEqual(await sentTo(RIDER), ['New delivery waiting']);
  await call('PUT', `/riders/accept-order/${first.order_id}`, { as: 'rider' });
  await confirmedOrder();
  assert.deepEqual(await sentTo(RIDER), [], 'busy');
  await call('PUT', `/riders/picked-up/${first.order_id}`, { as: 'rider' });
  await call('PUT', `/riders/mark-delivered/${first.order_id}`, { as: 'rider' });
  await call('PUT', `/riders/status/${users.rider.id}`, { as: 'rider', body: { status: 'offline' } });
  await confirmedOrder();
  assert.deepEqual(await sentTo(RIDER), [], 'off duty');
  await call('PUT', `/riders/status/${users.rider.id}`, { as: 'rider', body: { status: 'available' } });
});

test('a cancelled order is announced only when it was paid', async () => {
  const unpaid = await placeOrder();
  await setStatus(unpaid.order_id, 'cancelled');
  assert.deepEqual(await sentTo(CUSTOMER), []);
  const paid = await confirmedOrder();
  await sentTo(CUSTOMER);
  await setStatus(paid.order_id, 'cancelled');
  assert.deepEqual(await sentTo(CUSTOMER), ['Your order was cancelled']);
});

test('the rider hears when the office cancels their delivery', async () => {
  const { order_id } = await confirmedOrder();
  await call('PUT', `/riders/accept-order/${order_id}`, { as: 'rider' });
  await sentTo(RIDER);
  await setStatus(order_id, 'cancelled', 'admin');
  assert.deepEqual(await sentTo(RIDER), [`Order ${order_id} was cancelled`]);
});

test('a phone follows whoever signs in, and stops after signing out or removing the app', async () => {
  await register('other', CUSTOMER);
  await call('DELETE', '/users/push-token', { as: 'customer', body: { token: CUSTOMER } }); // not theirs any more
  await confirmedOrder();
  assert.deepEqual(await sentTo(CUSTOMER), [], "someone else's order");
  await register('customer', CUSTOMER);
  await call('DELETE', '/users/push-token', { as: 'customer', body: { token: CUSTOMER } });
  await confirmedOrder();
  assert.deepEqual(await sentTo(CUSTOMER), [], 'signed out');

  await register('customer', CUSTOMER);
  push.removed.add(CUSTOMER);
  await confirmedOrder();
  assert.equal((await sentTo(CUSTOMER)).length, 1);
  await confirmedOrder();
  assert.deepEqual(await sentTo(CUSTOMER), [], 'app removed');
});
