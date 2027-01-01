// What an account remembers for its owner: the theme, for the websites and for the phone apps apart
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { start, stop, call } = require('./helpers');

before(start);
after(stop);

const themeOf = async (as) => (await call('GET', '/users/profile', { as })).data.data.user.metadata?.theme;
const choose = (as, body) => call('PUT', '/users/preferences', { as, body });

test('an account remembers its theme, the websites and the phone apps apart', async () => {
  assert.equal(await themeOf('customer'), undefined);
  assert.deepEqual((await choose('customer', { client: 'web', theme: 'dark' })).data, { theme: { web: 'dark' } });
  assert.deepEqual((await choose('customer', { client: 'app', theme: 'light' })).data, { theme: { web: 'dark', app: 'light' } });
  assert.deepEqual((await choose('customer', { client: 'web', theme: 'auto' })).data.theme, { web: 'auto', app: 'light' });
  assert.deepEqual(await themeOf('customer'), { web: 'auto', app: 'light' });
});

test('one account cannot change another, and nobody is signed out by it', async () => {
  await choose('manager1', { client: 'web', theme: 'dark' });
  assert.deepEqual(await themeOf('manager1'), { web: 'dark' });
  assert.equal((await themeOf('rider')), undefined);
  assert.equal((await call('GET', '/users/profile', { as: 'manager1' })).status, 200, 'the login still counts');
});

test('only known themes are kept, and only for somebody who is signed in', async () => {
  assert.equal((await call('PUT', '/users/preferences', { body: { client: 'web', theme: 'dark' } })).status, 401);
  for (const body of [{ client: 'web', theme: 'purple' }, { client: 'desk', theme: 'dark' }, { client: 'web' }, {}, { client: ['web'], theme: 'dark' }, { client: 'web', theme: { a: 1 } }]) {
    assert.equal((await choose('rider', body)).status, 400, JSON.stringify(body));
  }
  assert.equal(await themeOf('rider'), undefined);
});
