// The arithmetic behind the insights. No server needed.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { forecast } = require('../services/insights/forecast');
const { readThemes } = require('../services/insights/reviews');

const TODAY = new Date(2026, 5, 15, 9); // a Monday
/** `n` days up to yesterday, with the orders `f` gives for a weekday (0 is Sunday) */
const past = (n, f) => Array.from({ length: n }, (_, i) => { const d = new Date(2026, 5, 15 - n + i, 12); return { date: d.toISOString().slice(0, 10), orders: f(d.getDay(), i) }; });

test('a steady week repeats itself, weekday by weekday', () => {
  const { days, off_by_percent, weeks } = forecast(past(56, (day) => (day === 5 ? 30 : 10)), TODAY);
  assert.deepEqual(days.map((d) => d.expected), [10, 10, 10, 10, 30, 10, 10], 'Friday is the fifth day from Monday');
  assert.deepEqual([days[0].date, days[6].date], ['2026-06-15', '2026-06-21']);
  assert.equal(off_by_percent, 0);
  assert.equal(weeks, 8);
  assert.ok(days.every((d) => d.low < d.expected && d.expected < d.high), 'it never claims to be certain');
});

test('recent weeks count more than old ones', () => {
  const [monday] = forecast(past(56, (_, i) => (i < 28 ? 10 : 20)), TODAY).days;
  assert.ok(monday.expected > 15 && monday.expected < 20);
});

test('too little history gives no forecast instead of a guess', () => {
  assert.equal(forecast([], TODAY), null);
  assert.equal(forecast(past(10, () => 5), TODAY), null);
  assert.equal(forecast(past(56, (_, i) => (i > 50 ? 5 : 0)), TODAY), null, 'open for only a few days');
});

test('themes are counted from what guests wrote', () => {
  const themes = readThemes([
    { rating: 2, review_text: 'Food was cold and late' }, { rating: 1, review_text: 'Waited an hour, cold pizza' },
    { rating: 5, review_text: 'Delicious, and still hot' }, { rating: 5, review_text: '' }, { rating: 4, review_text: null },
  ]);
  const about = (name) => themes.find((t) => t.theme === name);
  assert.deepEqual([about('Temperature').good, about('Temperature').bad], [1, 2]);
  assert.equal(about('Speed').bad, 2);
  assert.match(about('Temperature').bad_quote, /cold/);
  assert.equal(about('Price'), undefined);
});

const { findOddDays, isOdd, readSteps } = require('../services/insights/office');
const daily = (f) => Array.from({ length: 43 }, (_, i) => ({ date: `day ${i}`, weekday: i % 7, orders: 50, cancelled: 1, minutes: 35, ...f(i) }));

test('an ordinary week raises no alarm, an odd day does', () => {
  assert.deepEqual(findOddDays(daily((i) => ({ orders: 50 + (i % 3) }))), []);
  const [odd, ...others] = findOddDays(daily((i) => (i === 40 ? { orders: 4 } : {})));
  assert.deepEqual([odd.what, odd.value, odd.usual, others.length], ['orders', 4, 50, 0]);
  assert.equal(findOddDays(daily((i) => (i === 41 ? { cancelled: 14 } : {})))[0].what, 'cancelled');
  assert.equal(findOddDays(daily((i) => (i === 39 ? { minutes: 95 } : {})))[0].what, 'minutes');
  assert.equal(findOddDays(daily(() => ({})), [{ weeks_ago: 0, orders: 2 }, { weeks_ago: 1, orders: 30 }, { weeks_ago: 2, orders: 31 }, { weeks_ago: 3, orders: 29 }])[0].usual, 30);
});

test('chance and too little history are not called odd', () => {
  assert.equal(isOdd(8, [5, 6, 4, 5]), false);
  assert.equal(isOdd(100, [5, 6]), false);
  assert.equal(isOdd(0, [0, 0, 0, 0]), false);
});

test('the slowest step is the one furthest over its aim', () => {
  assert.equal(readSteps({ accept: 4, find_rider: 20, cook: 30, wait_for_pickup: 3, ride: 20 }).slowest, 'find_rider');
  assert.equal(readSteps({ accept: 1, find_rider: null, cook: 10, wait_for_pickup: 1, ride: 9 }).slowest, null);
});
