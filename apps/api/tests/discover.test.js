// Finding food, with and without an account
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { start, stop, call, sql } = require('./helpers');

let restaurant;
before(async () => { ({ restaurant } = await start()); });
after(stop);

const search = async (q, more = '') => (await call('GET', `/public/search?q=${encodeURIComponent(q)}${more}`)).data;

test('visitors see restaurants and menus, but nothing private', async () => {
  const { status, data } = await call('GET', '/public/restaurants');
  assert.equal(status, 200);
  assert.ok(data.length >= 2);
  for (const secret of ['manager_id', 'tenant_id']) assert.ok(!(secret in data[0]), secret);
  const { data: place } = await call('GET', `/public/restaurants/${restaurant.restaurant_id}`);
  assert.ok(place.menu.length >= 2 && Array.isArray(place.reviews));
  assert.equal((await call('GET', '/public/restaurants/999999')).status, 404);
  assert.equal((await call('GET', '/public/restaurants/abc')).status, 400);
});

test('a wish in plain words finds the right dishes at the right price', async () => {
  const pizza = await search('pizza under 400 birr');
  assert.deepEqual(pizza.dishes.map((d) => d.name), ['Margherita Pizza']);
  assert.ok(pizza.dishes.every((d) => Number(d.price) <= 400));
  assert.deepEqual((await search('margarita')).dishes.map((d) => d.name), ['Margherita Pizza'], 'a typing mistake');
  assert.ok((await search('vegetarian')).dishes.every((d) => !/beef|burger/i.test(d.description)), 'no meat');
  assert.deepEqual((await search('unicorn')).dishes, []);
  assert.equal((await search('unicorn pizza')).exact, false, 'says that it is not quite what was asked');
});

test('sold out and deleted dishes and closed restaurants are treated as such', async () => {
  await sql("UPDATE MenuItems SET availability_status = FALSE WHERE name = 'Margherita Pizza'");
  assert.deepEqual((await search('margherita')).dishes, []);
  await sql("UPDATE MenuItems SET availability_status = TRUE WHERE name = 'Margherita Pizza'");
  await sql('UPDATE Restaurants SET paused_until = LOCALTIMESTAMP + INTERVAL \'10 hours\'');
  assert.deepEqual((await search('pizza open now')).dishes, []);
  assert.ok((await search('pizza')).dishes.every((d) => d.open === false), 'still shown, but marked');
  await sql('UPDATE Restaurants SET paused_until = NULL');
});

test('search survives odd input', async () => {
  for (const odd of ["'; DROP TABLE Orders; --", '100% _\\', '((', '']) assert.ok(Array.isArray((await search(odd)).dishes), odd);
  assert.equal((await call('GET', `/public/search?q=${'x'.repeat(400)}`)).status, 400);
  assert.ok((await search('pizza', '&lat=9.01&lng=38.76')).dishes[0].distance_km > 0);
  assert.equal((await search('pizza', '&lat=900&lng=x')).dishes[0].distance_km, null);
});
