// Reading what people type. No server needed.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { understand, correct } = require('../services/foodWords');

test('prices are understood in many ways', () => {
  const price = (text) => { const { min_price, max_price } = understand(text); return [min_price, max_price]; };
  assert.deepEqual(price('pizza under 300 birr'), [null, 300]);
  assert.deepEqual(price('I have a budget of 1,200'), [null, 1200]);
  assert.deepEqual(price('something for 250 br'), [null, 250]);
  assert.deepEqual(price('between 500 and 200 birr'), [200, 500]);
  assert.deepEqual(price('more than 400'), [400, null]);
  assert.deepEqual(price('pizza'), [null, null]);
  assert.deepEqual(price('I have 300'), [null, 300]);
  assert.deepEqual(price('ETB 450 at most'), [null, 450]);
  // Not every number is a price
  assert.deepEqual(price('lunch for 2'), [null, null]);
  assert.deepEqual(price('something within 30 minutes'), [null, null]);
  assert.deepEqual(price('food for 12 people'), [null, null]);
  assert.deepEqual(price('dinner for 4 under 600'), [null, 600]);
  assert.deepEqual(price('up to 5 km'), [null, null]);
});

test('dollars are not taken for birr', () => {
  const wants = understand('I have a $10 budget. What can I order?');
  assert.equal(wants.max_price, null);
  assert.equal(wants.foreign_money, true);
});

test('tastes, wishes and dishes are told apart', () => {
  const wants = understand('Find spicy chicken burgers open now, fast please');
  assert.deepEqual([wants.tastes, wants.words, wants.open, wants.fast], [['spicy'], ['chicken', 'burger'], true, true]);
  assert.deepEqual(understand('vegetarian food without meat').words, []);
  assert.deepEqual(understand('What should I eat tonight?').words, []);
  assert.deepEqual(understand('ጾም').tastes, ['fasting']);
});

test('small typing mistakes are repaired, short and known words are left alone', () => {
  const menu = ['margherita', 'pizza', 'shiro', 'burger'];
  assert.equal(correct('margarita', menu), 'margherita');
  assert.equal(correct('piza', menu), 'pizza');
  assert.equal(correct('burg', menu), 'burg');
  assert.equal(correct('sushi', menu), 'sushi');
});

test('strange input does no harm', () => {
  for (const odd of [null, undefined, '', '%_\\', "'; DROP TABLE Users; --", 'x'.repeat(5000), '((((', '🍕🍕']) assert.ok(understand(odd));
});
