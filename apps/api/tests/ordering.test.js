// What an order costs, how it is paid, and who may change it
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { start, stop, call, confirmedOrder, deliveredOrder, chapa, push, sql, users } = require('./helpers');

let restaurant, items, dish;
before(async () => { ({ restaurant, items } = await start()); dish = items[0]; });
after(stop);

const options = [
  { name: 'Size', required: true, max: 1, choices: [{ name: 'Small' }, { name: 'Large', price: 60 }] },
  { name: 'Extras', max: 2, choices: [{ name: 'Cheese', price: 25.5 }, { name: 'Olives', price: 10 }, { name: 'Truffle', price: 300, available: false }] },
];
const saveDish = (change) => call('PUT', `/menu-items/${dish.menu_item_id}`, { as: 'manager1', body: { ...dish, ...change } });
const line = (change) => ({ menu_item_id: dish.menu_item_id, quantity: 1, ...change });
const ask = (path, body, as = 'customer') => call('POST', `/orders/${restaurant.restaurant_id}${path}`, { as, body: { items: [line()], deliveryAddress: 'Bole Road 12', ...body } });
const quote = async (body, as) => (await ask('/quote', body, as)).data;
const order = (body, as) => ask('', body, as);
const settings = (body) => call('PUT', '/admin/settings', { as: 'admin', body });
const get = async (id, as = 'admin') => (await call('GET', `/orders/${id}`, { as })).data;
const status = (id, order_status, more, as = 'manager1') => call('PUT', `/orders/${id}/status`, { as, body: { order_status, ...more } });
const rider = (step, id, as = 'rider') => call('PUT', `/riders/${step}/${id}`, { as });

test('options of a dish are priced by the menu and shown to the kitchen', async () => {
  const saved = (await saveDish({ options })).data.options;
  const id = (group, name) => saved.find((g) => g.name === group).choices.find((c) => c.name === name).id;
  const price = Number(dish.price);

  assert.match((await order()).data.message, /Choose "Size"/);
  assert.match((await order({ items: [line({ choices: [id('Size', 'Small'), id('Size', 'Large')] })] })).data.message, /at most 1/);
  assert.match((await order({ items: [line({ choices: [id('Size', 'Large'), id('Extras', 'Truffle')] })] })).data.message, /sold out/);
  assert.match((await order({ items: [line({ choices: [id('Size', 'Large'), 'free-lunch'] })] })).data.message, /have changed/);

  const both = [line({ quantity: 2, choices: [id('Size', 'Large'), id('Extras', 'Cheese')], note: 'No onions' }), line({ choices: [id('Size', 'Small')] })];
  const { status: created, data } = await order({ items: both });
  assert.equal(created, 201);
  assert.equal(data.commission, undefined);
  assert.equal(Number(data.total_price), 2 * (price + 85.5) + price);
  await call('PUT', `/orders/${data.order_id}/payment-status`, { as: 'admin', body: { payment_status: 'paid' } });
  const [kitchen] = (await call('GET', `/orders/restaurant/${restaurant.restaurant_id}?active=true`, { as: 'manager1' })).data;
  assert.deepEqual(kitchen.items[0].options.map((o) => o.name), ['Large', 'Cheese']);
  assert.equal(kitchen.items[0].note, 'No onions');

  await saveDish({ options: undefined });
  assert.equal((await call('GET', `/menu-items/${dish.menu_item_id}`, { as: 'manager1' })).data.options.length, 2, 'kept when not sent');
  assert.equal((await saveDish({ options: [{ name: 'Empty', choices: [] }] })).status, 400);
  await saveDish({ options: [] });
});

test('fees and commission start at zero, and add up when the office sets them', async () => {
  const price = Number(dish.price);
  assert.deepEqual(await quote(), { food_price: price.toFixed(2), discount: '0.00', customer_fee: '0.00', total_price: price.toFixed(2), promo_error: null, cash: false });
  for (const wrong of [{ commission_percent: 51 }, { customer_fee: -1 }, { customer_fee: '5' }, { cash_enabled: 'yes' }, { unknown: 1 }, {}]) assert.equal((await settings(wrong)).status, 400, JSON.stringify(wrong));
  assert.equal((await call('PUT', '/admin/settings', { as: 'manager1', body: { customer_fee: 1 } })).status, 403);
  await settings({ customer_fee: 40, rider_fee: 35, commission_percent: 12.5 });

  const { data } = await order();
  assert.deepEqual([data.food_price, data.customer_fee, data.total_price, data.delivery_fee].map(Number), [price, 40, price + 40, 35]);
  assert.equal(Number((await get(data.order_id)).commission), Math.round(price * 12.5) / 100);
  assert.equal((await get(data.order_id, 'customer')).commission, undefined, 'customers do not see it');
  await call('POST', '/chapa/initiate-payment', { as: 'customer', body: { order_id: data.order_id } });
  assert.equal(Number([...chapa.transactions.values()].at(-1).amount), price + 40);

  await settings({ min_order: 100000 });
  assert.match((await order()).data.message, /smallest order/);
  await settings({ customer_fee: 0, rider_fee: 25, commission_percent: 0, min_order: 0 });
});

test('promo codes are checked by the server and cannot be used too often', async () => {
  const price = Number(dish.price);
  const add = (body) => call('POST', '/admin/promos', { as: 'admin', body });
  assert.equal((await add({ code: 'lunch20', percent: 20, max_discount: 50, max_uses: 1 })).status, 201);
  assert.equal((await add({ code: 'LUNCH20', percent: 10 })).status, 409);
  for (const wrong of [{ code: 'A', percent: 5 }, { code: 'BOTH', percent: 5, amount: 5 }, { code: 'NONE' }, { code: 'FREE', percent: 100 }]) assert.equal((await add(wrong)).status, 400, wrong.code);
  assert.equal((await call('POST', '/admin/promos', { as: 'customer', body: { code: 'MINE', percent: 90 } })).status, 403);

  const off = Math.min(50, price * 0.2);
  assert.equal(Number((await quote({ promoCode: ' lunch20 ' })).total_price), price - off);
  const wrong = await quote({ promoCode: 'NOPE' });
  assert.match(wrong.promo_error, /does not exist/);
  assert.equal(Number(wrong.total_price), price, 'the rest is still shown');
  assert.equal((await order({ promoCode: 'NOPE' })).status, 400, 'but it is never dropped silently');

  // Two customers at the same moment, one use left
  const answers = await Promise.all(['customer', 'other'].map((as) => order({ promoCode: 'LUNCH20' }, as)));
  assert.deepEqual(answers.map((a) => a.status).sort(), [201, 400]);
  const { data: used } = answers.find((a) => a.status === 201);
  assert.equal(Number(used.discount), off);
  assert.match((await quote({ promoCode: 'LUNCH20' })).promo_error, /used/);
  await status(used.order_id, 'cancelled', {}, 'admin');
  assert.equal((await quote({ promoCode: 'LUNCH20' })).promo_error, null, 'a cancelled order gives it back');

  await add({ code: 'BIG', amount: 100000 });
  assert.equal(Number((await quote({ promoCode: 'BIG' })).total_price), 1, 'never free');
  await call('PUT', '/admin/promos/BIG', { as: 'admin', body: { amount: 10, active: false } });
  assert.match((await quote({ promoCode: 'BIG' })).promo_error, /does not exist/);
});

test('cash orders go straight to the kitchen, and the money is followed to the office', async () => {
  assert.equal((await order({ paymentMethod: 'cash' })).status, 400, 'off until the office allows it');
  await settings({ cash_enabled: true });
  assert.equal((await quote()).cash, true);
  assert.match((await order({ paymentMethod: 'cash' }, 'other')).data.message, /phone number/);
  const { data } = await order({ paymentMethod: 'cash', note: 'Blue gate' });
  assert.ok(data.promised_at && data.payment_status === 'pending');
  assert.match((await order({ paymentMethod: 'cash' })).data.message, /already have a cash order/);
  assert.equal((await call('POST', '/chapa/initiate-payment', { as: 'customer', body: { order_id: data.order_id } })).status, 409);
  assert.equal((await call('DELETE', `/orders/${data.order_id}`, { as: 'manager1' })).status, 409);

  assert.equal((await status(data.order_id, 'confirmed')).status, 200);
  const waiting = (await call('GET', '/riders/available-orders', { as: 'rider' })).data.find((o) => o.order_id === data.order_id);
  assert.deepEqual([waiting.cash_to_collect, waiting.note], [data.total_price, undefined], 'the note is for the rider who takes it');
  await rider('accept-order', data.order_id);
  assert.equal((await call('GET', '/riders/accepted-orders', { as: 'rider' })).data[0].note, 'Blue gate');
  for (const step of ['picked-up', 'mark-delivered']) assert.equal((await rider(step, data.order_id)).status, 200, step);
  const past = (await call('GET', '/riders/delivered-orders', { as: 'rider' })).data[0];
  assert.deepEqual([past.order_id, past.phone_number, past.note, past.customer_latitude], [data.order_id, undefined, undefined, undefined], 'no contact details afterwards');
  const done = await get(data.order_id);
  assert.equal(done.payment_status, 'paid');
  assert.equal(new Date(done.promised_at).getTime(), new Date(data.promised_at).getTime(), 'the promise stays');

  const held = async () => Number((await call('GET', `/earnings/${users.rider.id}`, { as: 'rider' })).data.cash_held);
  assert.equal(await held(), Number(data.total_price));
  const gone = await call('DELETE', `/riders/${users.rider.id}`, { as: 'admin' });
  assert.equal(gone.status, 409);
  assert.match(gone.data.message, /in cash/);
  const receive = (amount) => call('POST', `/admin/riders/${users.rider.id}/cash-received`, { as: 'admin', body: { amount } });
  assert.equal((await receive(1)).status, 409, 'a wrong amount records nothing');
  assert.equal(await held(), Number(data.total_price));
  assert.equal((await receive(Number(data.total_price))).status, 200);
  assert.equal(await held(), 0);

  await settings({ cash_limit: 1 });
  assert.equal((await quote()).cash, false);
  await settings({ cash_enabled: false, cash_limit: 2000 });
});

test('a repeated request makes no second order', async () => {
  const requestId = 'attempt-0001';
  const answers = await Promise.all([1, 2, 3].map(() => order({ requestId })));
  assert.deepEqual(answers.map((a) => a.status).sort(), [200, 200, 201]);
  assert.equal(new Set(answers.map((a) => a.data.order_id)).size, 1);
  assert.notEqual((await order({ requestId }, 'other')).data.order_id, answers[0].data.order_id, 'only for the same person');
});

test('a paused restaurant takes no orders until it opens again', async () => {
  const pause = (minutes, as = 'manager1') => call('PUT', '/restaurants/pause', { as, body: { minutes } });
  assert.equal((await pause(7)).status, 400);
  assert.equal((await pause(30, 'customer')).status, 403);
  await pause(30);
  assert.equal((await call('GET', '/restaurants', { as: 'customer' })).data.find((r) => r.restaurant_id === restaurant.restaurant_id).paused, true);
  assert.match((await order()).data.message, /busy/);
  await pause(0);
  assert.equal((await order()).status, 201);
});

test('customers can cancel until the restaurant accepts, and read why others cancelled', async () => {
  const { data } = await order();
  assert.equal((await call('PUT', `/orders/${data.order_id}/cancel`, { as: 'other' })).status, 404);
  assert.equal((await call('PUT', `/orders/${data.order_id}/cancel`, { as: 'customer' })).status, 200);
  assert.equal((await get(data.order_id)).cancelled_by, 'customer');
  const accepted = await confirmedOrder();
  assert.equal((await call('PUT', `/orders/${accepted.order_id}/cancel`, { as: 'customer' })).status, 409);
  await status(accepted.order_id, 'cancelled', { reason: 'No more injera' });
  const { cancelled_by, cancel_reason } = await get(accepted.order_id, 'customer');
  assert.deepEqual([cancelled_by, cancel_reason], ['restaurant', 'No more injera']);
  assert.equal((await status(accepted.order_id, 'confirmed')).status, 409, 'cancelled is final');
});

test('the kitchen only moves forward, and riders hear when food is ready', async () => {
  const phone = 'ExponentPushToken[rider-phone-0002]';
  await call('PUT', '/users/push-token', { as: 'rider', body: { token: phone } });
  const { order_id } = await confirmedOrder();
  await rider('accept-order', order_id);
  push.sent.length = 0;
  assert.equal((await status(order_id, 'ready')).status, 200);
  await new Promise((resolve) => { setTimeout(resolve, 150); });
  assert.deepEqual(push.sent.filter((m) => m.to === phone).map((m) => m.title), [`Order ${order_id} is ready`]);
  assert.equal((await status(order_id, 'preparing')).status, 409);
  assert.ok((await get(order_id)).ready_at);

  assert.equal((await rider('release', order_id)).status, 200);
  assert.equal((await get(order_id)).rider_name, null);
  assert.ok((await call('GET', '/riders/available-orders', { as: 'rider' })).data.some((o) => o.order_id === order_id));
  await rider('accept-order', order_id);
  await rider('picked-up', order_id);
  assert.equal((await rider('release', order_id)).status, 409, 'not once the food is in the bag');
  assert.equal((await status(order_id, 'cancelled')).status, 409, 'nor can the restaurant cancel then');
  await rider('mark-delivered', order_id);
});

test('a rider carries at most three orders', async () => {
  const mine = [];
  for (let i = 0; i < 4; i += 1) mine.push((await confirmedOrder()).order_id);
  const answers = [];
  for (const id of mine) answers.push((await rider('accept-order', id)).status);
  assert.deepEqual(answers, [200, 200, 200, 409]);
  for (const id of mine.slice(0, 3)) await rider('release', id);
  const together = await Promise.all(mine.map((id) => rider('accept-order', id)));
  assert.equal(together.filter((r) => r.status === 200).length, 3, 'not even all at once');
  for (const id of mine) await rider('release', id);
});

test('the customer sees where the rider is, only while the food is moving', async () => {
  const { order_id } = await confirmedOrder();
  await rider('accept-order', order_id);
  const here = (body, as = 'rider') => call('PUT', '/riders/position', { as, body });
  assert.equal((await here({ latitude: 9.01, longitude: 38.76 })).status, 204);
  assert.equal((await here({ latitude: 91, longitude: 38 })).status, 400);
  assert.equal((await here({ latitude: 9, longitude: 38 }, 'customer')).status, 403);
  assert.equal((await get(order_id, 'customer')).rider_latitude, null);
  await rider('picked-up', order_id);
  assert.equal((await get(order_id, 'customer')).rider_latitude, 9.01);
  await sql(`UPDATE Orders SET latitude = 9.02, longitude = 38.77 WHERE order_id = ${order_id}`);
  assert.ok((await get(order_id, 'customer')).arrives_in > 3, 'and about when it arrives');
  await sql("UPDATE Riders SET position_at = LOCALTIMESTAMP - INTERVAL '5 minutes'");
  assert.equal((await get(order_id, 'customer')).rider_latitude, null, 'an old position says nothing');
  await rider('mark-delivered', order_id);
});

test('a skipped delivery is gone for that rider only', async () => {
  const { order_id } = await confirmedOrder();
  const sees = async (as) => (await call('GET', '/riders/available-orders?lat=9.01&lng=38.76', { as })).data.find((o) => o.order_id === order_id);
  assert.ok((await sees('rider')).distance_km > 0);
  assert.equal((await rider('skip', order_id)).status, 204);
  assert.equal(await sees('rider'), undefined);
  await sql('UPDATE SkippedDeliveries SET skipped_at = skipped_at - INTERVAL \'20 minutes\'');
  assert.ok(await sees('rider'), 'after a while it comes back, so no paid order is forgotten');
  assert.ok((await call('GET', `/orders/${order_id}`, { as: 'admin' })).data.rider_id === null);
  const { data } = await call('GET', '/riders/stats', { as: 'rider' });
  assert.ok(data.delivered >= 1 && data.on_time <= data.delivered && Array.isArray(data.busy_hours));
  assert.equal((await call('GET', '/riders/stats', { as: 'customer' })).status, 403);
});

test('addresses and favourites belong to one customer', async () => {
  const mine = (method, path, body, as = 'customer') => call(method, `/customers${path}`, { as, body });
  assert.equal((await mine('POST', '/addresses', { label: 'Work', address: ' ' })).status, 400);
  const { data: work } = await mine('POST', '/addresses', { label: 'Work', address: 'Kazanchis, 4th floor', latitude: 9.02, longitude: 38.77 });
  assert.equal(work.latitude, 9.02);
  await mine('POST', '/addresses', { label: 'Home', address: 'Bole Road 12' });
  assert.equal((await mine('GET', '/addresses')).data[0].label, 'Home');
  await order({ addressId: work.address_id });
  assert.equal((await mine('GET', '/addresses')).data[0].label, 'Work', 'the one used last comes first');
  assert.equal((await mine('PUT', `/addresses/${work.address_id}`, { address: 'Stolen' }, 'other')).status, 404);
  assert.equal((await mine('DELETE', `/addresses/${work.address_id}`, undefined, 'other')).status, 404);
  assert.equal((await mine('DELETE', `/addresses/${work.address_id}`)).status, 204);
  assert.equal((await mine('GET', '/addresses', undefined, 'manager1')).status, 403);

  for (let i = 0; i < 2; i += 1) assert.equal((await mine('PUT', `/favorites/${restaurant.restaurant_id}`)).status, 204);
  assert.deepEqual((await mine('GET', '/favorites')).data, [restaurant.restaurant_id]);
  assert.deepEqual((await mine('GET', '/favorites', undefined, 'other')).data, []);
  await mine('DELETE', `/favorites/${restaurant.restaurant_id}`);
  assert.deepEqual((await mine('GET', '/favorites')).data, []);
});

test('the office sees who gets what', async () => {
  const money = async () => (await call('GET', '/admin/money?days=1', { as: 'admin' })).data;
  const mine = (m) => m.restaurants.find((r) => r.restaurant_id === restaurant.restaurant_id) ?? { food: 0, payout: 0 };
  await settings({ commission_percent: 10, customer_fee: 30 });
  const first = await money();
  const { order_id } = await deliveredOrder();
  const { food_price: food } = await get(order_id);
  const second = await money();
  const grew = (key) => Math.round((Number(second[key]) - Number(first[key])) * 100) / 100;
  assert.equal(grew('online'), Number(food) + 30);
  assert.equal(grew('commission'), Number(food) / 10);
  assert.equal(grew('for_restaurants'), Number(food) * 0.9);
  assert.equal(Math.round((mine(second).payout - mine(first).payout) * 100) / 100, Number(food) * 0.9);
  assert.equal((await call('GET', '/admin/money', { as: 'manager1' })).status, 403);
  assert.equal((await call('GET', '/admin/reviews', { as: 'manager1' })).status, 403);
  assert.equal((await call('GET', '/admin/reviews', { as: 'admin' })).status, 200);
});
