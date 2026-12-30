// What the office should know: days that are not normal, the slowest step, and why orders are cancelled
const q = require('../../queries/officeInsightQueries');
const { remember } = require('../../utils/remember');

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const median = (values) => { const s = [...values].sort((a, b) => a - b); return s.length ? (s[Math.floor((s.length - 1) / 2)] + s[Math.ceil((s.length - 1) / 2)]) / 2 : 0; };

/**
 * Is `value` out of line with `others`? The median and the median distance from it do not let one odd day hide the next.
 * Counts also vary by chance, by about their square root, so that much is always normal.
 */
const isOdd = (value, others) => {
  if (others.length < 3) return false;
  const middle = median(others);
  const spread = Math.max(1.4826 * median(others.map((o) => Math.abs(o - middle))), Math.sqrt(Math.max(1, middle)));
  return Math.abs(value - middle) > 3 * spread;
};

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
/** Sunday 27 December */
const dayName = ({ date, weekday }) => { const [, month, day] = date.split('-').map(Number); return month ? `${DAYS[weekday]} ${day} ${MONTHS[month - 1]}` : DAYS[weekday]; };

/** Unusual days among the last seven, and today so far */
const findOddDays = (daily, soFar = []) => {
  const found = [];
  const today = daily.at(-1);
  const before = soFar.filter((s) => s.weeks_ago > 0).map((s) => s.orders);
  const now = soFar.find((s) => s.weeks_ago === 0)?.orders ?? 0;
  if (isOdd(now, before)) found.push({ date: today.date, what: 'orders', value: now, usual: median(before), text: `Today has ${now} orders so far. By this time a ${DAYS[today.weekday]} usually has ${Math.round(median(before))}.` });
  daily.slice(-8, -1).forEach((day, i, week) => {
    const at = daily.length - 1 - week.length + i;
    const same = daily.filter((d, k) => k < at && d.weekday === day.weekday && d.orders + d.cancelled > 0);
    const name = dayName(day);
    if (isOdd(day.orders, same.map((d) => d.orders))) found.push({ date: day.date, what: 'orders', value: day.orders, usual: median(same.map((d) => d.orders)), text: `${name} had ${day.orders} orders, usually ${Math.round(median(same.map((d) => d.orders)))}.` });
    const recent = daily.slice(Math.max(0, at - 28), at);
    if (day.cancelled >= 3 && isOdd(day.cancelled, recent.map((d) => d.cancelled))) found.push({ date: day.date, what: 'cancelled', value: day.cancelled, usual: median(recent.map((d) => d.cancelled)), text: `${name} had ${day.cancelled} cancelled orders, usually ${Math.round(median(recent.map((d) => d.cancelled)))}.` });
    const times = recent.map((d) => d.minutes).filter((m) => m !== null);
    if (day.minutes !== null && day.orders >= 5 && isOdd(day.minutes, times)) found.push({ date: day.date, what: 'minutes', value: day.minutes, usual: median(times), text: `Deliveries took ${day.minutes} minutes on ${name}, usually ${Math.round(median(times))}.` });
  });
  return found.reverse();
};

const STEPS = [['accept', 'Restaurants accept', 5], ['find_rider', 'A rider takes the order', 8], ['cook', 'The kitchen cooks', 25], ['wait_for_pickup', 'Ready food waits for the rider', 6], ['ride', 'The rider is on the way', 25]];
/** The step furthest over the time it should take */
const readSteps = (steps) => {
  const list = STEPS.map(([key, name, aim]) => ({ key, name, minutes: steps[key], aim })).filter((s) => s.minutes !== null && s.minutes >= 0);
  const over = list.filter((s) => s.minutes > s.aim).sort((a, b) => b.minutes / b.aim - a.minutes / a.aim);
  return { steps: list, slowest: over[0]?.key ?? null };
};

/** A minute old is new enough for figures over weeks, and the summary asks for the same ones */
const getInsights = remember(async (days) => {
  const [daily, soFar, steps, restaurants, riders, cancellations] = await Promise.all([q.getDaily(), q.getSoFar(), q.getSteps(days), q.getRestaurants(days), q.getRiders(days), q.getCancellations(days)]);
  const share = (r) => r.cancelled / Math.max(1, r.orders + r.cancelled);
  return {
    days, odd_days: findOddDays(daily, soFar), ...readSteps(steps), late: steps.late, delivered: steps.delivered,
    cancellations: { ...cancellations, total: cancellations.by.reduce((s, c) => s + c.orders, 0) },
    // At least a few orders, or one bad evening makes a restaurant look unreliable
    needs_attention: restaurants.filter((r) => r.orders + r.cancelled >= 8 && (share(r) > 0.15 || (r.delivered >= 8 && r.late / r.delivered > 0.4) || r.accept_minutes > 12))
      .map((r) => ({ name: r.name, orders: r.orders, cancelled: r.cancelled, late: r.late, delivered: r.delivered, accept_minutes: r.accept_minutes })).slice(0, 8),
    riders: riders.slice(0, 10), restaurants: restaurants.slice(0, 10),
  };
}, process.env.NODE_ENV === 'test' ? 0 : 60 * 1000);

const describe = (f) => {
  const points = f.odd_days.slice(0, 3).map((o) => ({ kind: o.what === 'orders' && o.value > o.usual ? 'good' : 'act', text: o.text }));
  const slow = f.steps.find((s) => s.key === f.slowest);
  if (slow) points.push({ kind: 'act', text: `${slow.name}: ${slow.minutes} minutes on average, and ${slow.aim} would be good. This is the slowest step.` });
  if (f.delivered) points.push({ kind: f.late / f.delivered > 0.2 ? 'act' : 'good', text: `${f.delivered - f.late} of ${f.delivered} deliveries came on time.` });
  if (f.cancellations.total) points.push({ kind: 'note', text: `${f.cancellations.total} orders were cancelled, most by the ${f.cancellations.by[0].name}${f.cancellations.reasons[0] ? `. The most common reason: ${f.cancellations.reasons[0].name.toLowerCase()}` : ''}.` });
  if (f.needs_attention[0]) points.push({ kind: 'act', text: `${f.needs_attention.map((r) => r.name).slice(0, 3).join(', ')} ${f.needs_attention.length === 1 ? 'cancels, delays or answers' : 'cancel, delay or answer'} worse than the others.` });
  return points.length ? points : [{ kind: 'note', text: 'Nothing unusual. Once there are more orders, odd days and slow steps show up here.' }];
};

module.exports = { getInsights, describe, findOddDays, isOdd, readSteps };
