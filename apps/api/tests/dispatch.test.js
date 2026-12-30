// Which delivery comes first for a rider, and when food arrives. No server needed.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { bestFirst, arrivesIn } = require('../services/dispatch');

const NOW = Date.parse('2026-12-30T12:00:00Z');
const order = (id, change) => ({ order_id: id, order_status: 'confirmed', delivery_fee: '25', promised_at: new Date(NOW + 60 * 60000), latitude: 9.0, longitude: 38.76, ...change });
const ids = (orders, rider) => bestFirst(orders, rider, NOW).map((o) => o.order_id);

test('near food comes before far food, and late food before both', () => {
  const rider = { latitude: 9.0, longitude: 38.76 };
  const near = order(1), far = order(2, { latitude: 9.05 }), late = order(3, { latitude: 9.01, promised_at: new Date(NOW - 5 * 60000) });
  assert.deepEqual(ids([far, near], rider), [1, 2]);
  assert.deepEqual(ids([far, near, late], rider), [3, 1, 2]);
});

test('without a position the most urgent comes first, and nothing is hidden', () => {
  assert.deepEqual(ids([order(1), order(2, { promised_at: new Date(NOW + 5 * 60000) }), order(3, { order_status: 'ready' })], null), [2, 3, 1]);
  assert.equal(bestFirst([order(1, { promised_at: null, latitude: null })], null, NOW)[0].distance_km, null);
});

test('arrival is estimated from the distance, or not at all', () => {
  const door = { latitude: 9.02, longitude: 38.76 };
  assert.equal(arrivesIn(null, door), null);
  assert.equal(arrivesIn({ latitude: 9.02, longitude: 38.76 }, door), 4);
  assert.ok(arrivesIn({ latitude: 9.0, longitude: 38.76 }, door) > arrivesIn({ latitude: 9.01, longitude: 38.76 }, door));
});
