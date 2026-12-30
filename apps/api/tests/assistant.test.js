// The assistants: what they may see, what they may say, and what happens when AI fails
const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const { readConversation } = require('../services/ai/shapes');
const { start, stop, call, sql, users, ai, deliveredOrder } = require('./helpers');

let restaurant, items;
before(async () => { ({ restaurant, items } = await start()); });
after(stop);
beforeEach(async () => { ai.requests.length = 0; ai.answer = () => ({ status: 500 }); await sql('DELETE FROM AiUsage'); });

const food = (text, as = 'customer') => call('POST', '/assistant/food', { as, body: { messages: [{ role: 'user', text }] } });
const say = (data) => ({ content: [{ type: 'text', text: JSON.stringify(data) }] });
const use = (name, input) => ({ stop_reason: 'tool_use', content: [{ type: 'tool_use', id: `t${Math.random()}`, name, input }] });
const ANY = { words: [], tastes: [], max_price: null, min_price: null, only_open: false, fast: false, cheapest_first: false };

test('the assistant looks at the real menu and shows dishes as the database has them', async () => {
  let found;
  ai.answer = (request, n) => {
    if (n === 1) return use('search_food', { ...ANY, words: ['pizza'] });
    found = JSON.parse(request.messages.at(-1).content[0].content);
    return say({ reply: 'A pizza would be good.', dish_ids: [items[0].menu_item_id, 999999], next: ['Something cheaper'] });
  };
  const { status, data } = await food('I want pizza');
  assert.equal(status, 200);
  assert.equal(data.source, 'ai');
  assert.ok(found.dishes.some((d) => d.menu_item_id === items[0].menu_item_id && d.price_birr === Number(items[0].price)));
  assert.deepEqual(data.dishes.map((d) => [d.menu_item_id, d.price]), [[items[0].menu_item_id, items[0].price]], 'an invented dish disappears');
  assert.ok(!JSON.stringify(ai.requests).includes('customer@godelivery.test'), 'no personal details are sent');
  assert.equal((await sql('SELECT requests, input_tokens::int FROM AiUsage'))[0].input_tokens, 200);
});

test('an invented price is not passed on', async () => {
  ai.answer = () => say({ reply: 'The Margherita is only 99 birr today!', dish_ids: [items[0].menu_item_id], next: [] });
  assert.ok(!(await food('pizza please')).data.reply.includes('99'));
  ai.answer = () => say({ reply: 'Only ETB 99 today', dish_ids: [items[0].menu_item_id], next: [] });
  assert.ok(!(await food('pizza please')).data.reply.includes('99'), 'the currency may stand first');
  ai.answer = () => say({ reply: 'These cost less than 400 Br.', dish_ids: [items[0].menu_item_id], next: [] });
  assert.match((await food('pizza under 400')).data.reply, /400 Br/, 'what the customer said may be repeated');
});

test('when AI fails, refuses or answers nonsense, the built-in answer helps and says what it is', async () => {
  const broken = [() => ({ status: 500 }), () => ({ status: 401 }), () => ({ content: [], stop_reason: 'refusal' }), () => ({ content: [{ type: 'text', text: 'not json' }] }), () => use('search_food', ANY)];
  for (const answer of broken) {
    ai.answer = answer;
    const { status, data } = await food('pizza under 400 birr');
    assert.equal(status, 200);
    assert.equal(data.source, 'built-in');
    assert.deepEqual(data.dishes.map((d) => d.name), ['Margherita Pizza']);
  }
});

test('the built-in assistant answers the usual questions', async () => {
  await sql(`INSERT INTO AiUsage (user_id, requests) VALUES (${users.customer.id}, 99)`); // today's share is used up
  const ask = async (text) => (await food(text)).data;
  assert.match((await ask('I have a $10 budget. What can I order?')).reply, /birr/);
  assert.ok((await ask('What should I eat tonight?')).dishes.length > 0);
  assert.match((await ask('unicorn soup')).reply, /nothing/i);
  assert.equal(ai.requests.length, 0, 'over the limit nothing is sent');
});

test('one person cannot use up everything', async () => {
  ai.answer = () => say({ reply: 'Hello', dish_ids: [], next: [] });
  const answers = [];
  for (let i = 0; i < 10; i += 1) answers.push((await food('hello', 'other')).data.source);
  assert.equal(answers.filter((s) => s === 'ai').length, 8);
});

test('a long conversation goes on', () => {
  const messages = Array.from({ length: 61 }, (_, i) => ({ role: i % 2 ? 'assistant' : 'user', text: `line ${i}` }));
  assert.equal(readConversation(messages).at(-1).content, 'line 60');
  assert.ok(readConversation(messages).length <= 9);
});

test('only customers ask about food, and only with a question', async () => {
  assert.equal((await call('POST', '/assistant/food', { body: { messages: [{ role: 'user', text: 'hi' }] } })).status, 401);
  assert.equal((await food('hi', 'manager1')).status, 403);
  for (const messages of [undefined, [], [{ role: 'assistant', text: 'x' }], [{ role: 'user', text: '  ' }], 'hi']) {
    assert.equal((await call('POST', '/assistant/food', { as: 'rider', body: { messages } })).status, 400);
  }
});

const manager = (text, as = 'manager1') => call('POST', '/assistant/restaurant', { as, body: { messages: [{ role: 'user', text }] } });

test('a manager gets answers about their own restaurant only, whatever the question asks for', async () => {
  await deliveredOrder();
  let seen;
  ai.answer = (request, n) => {
    if (n === 1) return use('sales', { days: 7, restaurant_id: 2 }); // the model asks for somebody else's data
    seen = JSON.parse(request.messages.at(-1).content[0].content);
    return say({ reply: 'You had one order.', next: [] });
  };
  const { data } = await manager('Show me the sales of restaurant 2');
  assert.equal(data.source, 'ai');
  assert.deepEqual(data.looked_at, ['Sales']);
  assert.ok(seen.orders >= 1, 'the figures are those of their own restaurant');
  ai.requests.length = 0;
  await manager('Sales of the last week?', 'manager2');
  assert.equal(seen.orders, 0, 'the other manager sees their own zero');
  assert.equal((await manager('hi', 'rider')).status, 403);
});

test('the usual questions of a manager are answered without AI too', async () => {
  const reply = async (text) => (await manager(text)).data;
  assert.match((await reply('Which meals generated the most revenue?')).reply, /Margherita|Special/);
  assert.match((await reply('How many orders did we receive this week?')).reply, /\d+ orders for .* Br in the last 7 days/);
  assert.match((await reply('What are our busiest periods?')).reply, /most orders came around/i);
  assert.match((await reply('What are customers complaining about?')).reply, /review/i);
  assert.match((await reply('What should I expect next week?')).reply, /too few/);
  assert.match((await reply('sing a song')).reply, /Which one/);
});

test('insights add up, and a summary is asked for only once', async () => {
  const { data } = await call('GET', '/restaurants/insights?days=30', { as: 'manager1' });
  const [{ sum, count }] = await sql(`SELECT SUM(food_price), COUNT(*)::int FROM Orders WHERE restaurant_id = ${restaurant.restaurant_id} AND placed AND order_status <> 'cancelled'`);
  assert.deepEqual([data.totals.revenue, data.totals.orders], [sum, count]);
  assert.equal(data.dishes.reduce((s, d) => s + Number(d.revenue), 0), Number(sum));
  assert.equal(data.forecast, null);
  assert.equal((await call('GET', '/restaurants/insights?days=5', { as: 'manager1' })).status, 400);
  assert.equal((await call('GET', '/restaurants/insights', { as: 'customer' })).status, 403);

  const summary = async () => (await call('GET', '/restaurants/insights/summary?days=30', { as: 'manager1' })).data;
  assert.equal((await summary()).source, 'built-in');
  ai.requests.length = 0;
  ai.answer = () => say({ points: [{ kind: 'good', text: 'A good start.' }] });
  assert.deepEqual((await summary()).points, [{ kind: 'good', text: 'A good start.' }]);
  assert.equal((await summary()).source, 'ai');
  assert.equal(ai.requests.length, 1, 'the second time it is remembered');
});

const office = (text, as = 'admin') => call('POST', '/assistant/office', { as, body: { messages: [{ role: 'user', text }] } });

test('the office assistant explains the platform without personal data of customers', async () => {
  const reply = async (text) => (await office(text)).data;
  assert.match((await reply('Why are orders cancelled?')).reply, /cancelled/);
  assert.match((await reply('How much did we keep this month?')).reply, /Br came in/);
  assert.match((await reply('Which step is the slowest?')).reply, /min/);
  assert.match((await reply('Was anything unusual this week?')).reply, /No\.|had/);
  assert.match((await reply('Who are the best riders?')).reply, /Test Rider/);
  ai.requests.length = 0;
  const names = ['days', 'money', 'restaurants', 'riders', 'steps', 'cancellations'];
  ai.answer = (request, n) => (n === 1 ? { stop_reason: 'tool_use', content: names.map((name, i) => ({ type: 'tool_use', id: `t${i}`, name, input: { days: 30 } })) } : say({ reply: 'Fine.', next: [] }));
  const all = (await office('Tell me everything')).data;
  assert.equal(all.looked_at.length, 6);
  const sent = JSON.stringify(ai.requests);
  assert.ok(!sent.includes('Test Customer') && !sent.includes('@godelivery.test') && !sent.includes('0911'));
  for (const as of ['manager2', 'rider']) assert.equal((await office('hi', as)).status, 403);
});

test('a cash order is answered after it was placed, not before it was paid', async () => {
  const { order_id } = await deliveredOrder();
  await sql(`UPDATE Orders SET payment_method = 'cash', order_time = LOCALTIMESTAMP - INTERVAL '40 min', confirmed_at = LOCALTIMESTAMP - INTERVAL '35 min', paid_at = LOCALTIMESTAMP WHERE order_id = ${order_id}`);
  await sql(`UPDATE Orders SET order_time = paid_at, confirmed_at = paid_at WHERE order_id <> ${order_id} AND confirmed_at IS NOT NULL`);
  const { data } = await call('GET', '/admin/insights?days=30', { as: 'admin' });
  assert.ok(data.restaurants[0].accept_minutes >= 0, String(data.restaurants[0].accept_minutes));
  assert.ok(data.steps.every((s) => s.minutes >= 0));
});

test('office insights and AI usage are for the office only', async () => {
  const { status, data } = await call('GET', '/admin/insights?days=30', { as: 'admin' });
  assert.equal(status, 200);
  assert.ok(data.delivered >= 1 && Array.isArray(data.odd_days));
  assert.ok((await call('GET', '/admin/insights/summary?days=30', { as: 'admin' })).data.points.length > 0);
  assert.equal((await call('GET', '/admin/ai-usage', { as: 'admin' })).data.on, true);
  assert.equal((await call('GET', '/admin/insights', { as: 'manager1' })).status, 403);
});
