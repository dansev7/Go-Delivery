// Tells open pages that something about an order changed. They then ask for the details themselves, with all the
// usual checks, so this channel carries no private data. It works for one server; pages also keep asking now and then.
const { EventEmitter } = require('node:events');

const changes = new EventEmitter();
changes.setMaxListeners(0);

/** Call after an order changed */
const orderChanged = (order) => changes.emit('order', { order_id: order.order_id, restaurant_id: order.restaurant_id, customer_id: order.customer_id, rider_id: order.rider_id });

const MOST = 6; // pages one person keeps open
const open = new Map(); // person -> their open lines
const BEAT = 25 * 1000; // hosts close connections that stay silent
/** Keeps `res` open and writes a line for every order that `concerns` this person */
const follow = (req, res, userId, concerns) => {
  if (res.destroyed || req.socket.destroyed) return; // left while we looked up who they are
  const lines = open.get(userId) ?? new Set();
  if (lines.size >= MOST) { // the oldest page connects again when it is still there
    const [oldest] = lines;
    lines.delete(oldest);
    oldest.end();
  }
  lines.add(res);
  open.set(userId, lines);
  res.set({ 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache, no-transform', 'X-Accel-Buffering': 'no' });
  res.flushHeaders();
  res.write(': connected\n\n');
  const tell = (order) => { if (concerns(order)) res.write(`data: ${JSON.stringify({ order_id: order.order_id })}\n\n`); };
  changes.on('order', tell);
  const beat = setInterval(() => res.write(': still here\n\n'), BEAT);
  const end = () => res.end();
  changes.on('end', end);
  // A login does not last for ever, so neither does this: the page connects again
  const limit = setTimeout(end, 30 * 60 * 1000);
  const stop = () => {
    clearInterval(beat); clearTimeout(limit);
    lines.delete(res);
    if (!lines.size) open.delete(userId);
    changes.off('order', tell); changes.off('end', end);
  };
  res.on('close', stop); // after it ended, by whomever
};
/** Before the server stops: pages connect again to the next one */
const hangUp = () => changes.emit('end');

const countOpen = () => [...open.values()].reduce((sum, lines) => sum + lines.size, 0);

module.exports = { orderChanged, follow, hangUp, countOpen };
