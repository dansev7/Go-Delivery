// Open lines are cleaned up, whoever ends them. No server needed.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { EventEmitter } = require('node:events');
const live = require('../services/live');

const page = () => {
  const res = Object.assign(new EventEmitter(), { destroyed: false, written: '', set() {}, flushHeaders() {}, write(text) { this.written += text; }, end() { this.destroyed = true; this.emit('close'); } });
  return [{ socket: { destroyed: false } }, res];
};

test('a page that left before we answered leaves nothing behind', () => {
  const [req, res] = page();
  req.socket.destroyed = true;
  live.follow(req, res, 1, () => true);
  assert.equal(live.countOpen(), 0);
});

test('one person keeps a few lines, and closed ones hear nothing', () => {
  const pages = Array.from({ length: 9 }, page);
  for (const [req, res] of pages) live.follow(req, res, 1, () => true);
  assert.equal(live.countOpen(), 6);
  live.orderChanged({ order_id: 5 });
  assert.equal(pages.filter(([, res]) => res.written.includes('"order_id":5')).length, 6);
  live.hangUp();
  assert.equal(live.countOpen(), 0);
});
