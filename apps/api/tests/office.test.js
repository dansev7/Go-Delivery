// Complaints of customers, and restaurants and riders who want to join
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { start, stop, call, sql, push, placeOrder, deliveredOrder } = require('./helpers');

before(start);
after(stop);

const complain = (body, as = 'customer') => call('POST', '/customers/complaints', { as, body });

test('a customer complains about their own order, and reads the answer', async () => {
  const { order_id } = await deliveredOrder();
  const wrong = { order_id, topic: 'missing', message: 'One pizza was missing' };
  assert.equal((await complain({ ...wrong, topic: 'weather' })).status, 400);
  assert.equal((await complain({ ...wrong, message: ' ' })).status, 400);
  assert.equal((await complain(wrong, 'other')).status, 409, 'not their order');
  assert.equal((await complain(wrong)).status, 201);
  assert.equal((await complain(wrong)).status, 409, 'one is enough');
  assert.equal((await complain({ ...wrong, order_id: (await placeOrder()).order_id })).status, 409, 'never paid, so nothing went wrong');

  assert.equal((await call('GET', '/admin/waiting', { as: 'admin' })).data.complaints, 1);
  const [open] = (await call('GET', '/admin/complaints', { as: 'admin' })).data;
  assert.deepEqual([open.order_id, open.customer_name, open.rider_name], [order_id, 'Test Customer', 'Test Rider']);
  assert.equal((await call('GET', '/admin/complaints', { as: 'manager1' })).status, 403);

  const phone = 'ExponentPushToken[complaint-phone]';
  await call('PUT', '/users/push-token', { as: 'customer', body: { token: phone } });
  const solve = (answer) => call('POST', `/admin/complaints/${open.complaint_id}/solve`, { as: 'admin', body: { answer } });
  assert.equal((await solve('')).status, 400);
  assert.equal((await solve('Sorry. We return 350 Br.')).status, 200);
  assert.equal((await solve('Again')).status, 409);
  await new Promise((resolve) => { setTimeout(resolve, 150); });
  assert.ok(push.sent.some((m) => m.to === phone && m.body.includes('350')));
  assert.equal((await call('GET', '/customers/complaints', { as: 'customer' })).data[0].answer, 'Sorry. We return 350 Br.');
  assert.deepEqual((await call('GET', '/customers/complaints', { as: 'other' })).data, []);
});

test('an application becomes an account only after the office agreed', async () => {
  const apply = (body) => call('POST', '/public/applications', { body });
  const rider = { kind: 'rider', name: 'Abel T', email: 'abel@godelivery.test', phone_number: '0911223344', vehicle: 'motorcycle' };
  assert.equal((await apply({ ...rider, vehicle: 'rocket' })).status, 400);
  assert.equal((await apply({ ...rider, email: 'nobody' })).status, 400);
  assert.equal((await apply(rider)).status, 201);
  assert.equal((await apply(rider)).status, 201, 'the second time gives nothing away');
  assert.equal((await sql("SELECT COUNT(*)::int AS n FROM Applications"))[0].n, 1);
  await apply(rider);
  assert.equal((await apply(rider)).status, 429, 'nobody fills the list');
  await sql("INSERT INTO Applications (kind, name, email, phone_number, business, location) VALUES ('restaurant', 'Sara', 'customer@godelivery.test', '0911', 'Sara Kitchen', 'Bole')");

  const waiting = (await call('GET', '/admin/applications', { as: 'admin' })).data;
  assert.deepEqual(waiting.map((a) => [a.name, a.has_account]), [['Sara', true], ['Abel T', false]]);
  const decide = (a, what, as = 'admin') => call('POST', `/admin/applications/${a.application_id}/${what}`, { as, body: { note: 'Licence seen' } });
  const [sara, abel] = waiting;
  assert.equal((await decide(abel, 'approve', 'manager1')).status, 403);
  assert.equal((await decide(sara, 'approve')).status, 409, 'the email is taken');
  assert.equal((await decide(sara, 'decline')).status, 200);
  const { status, data } = await decide(abel, 'approve');
  assert.equal(status, 200);
  assert.equal((await decide(abel, 'approve')).status, 409);
  const signedIn = await call('POST', '/users/login', { body: data });
  assert.deepEqual([signedIn.status, signedIn.data.user.role], [200, 'rider']);
  assert.ok(!JSON.stringify(await sql('SELECT * FROM Applications')).includes(data.password), 'the password is kept nowhere');

  // Who leaves takes their details along
  assert.equal((await call('DELETE', `/riders/${signedIn.data.user.user_id}`, { as: 'admin' })).status, 200);
  assert.deepEqual((await sql('SELECT name FROM Applications')).map((a) => a.name), ['Sara']);
});
