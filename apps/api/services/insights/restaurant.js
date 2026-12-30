// How a restaurant is doing, in facts. Numbers come from the orders; nothing here is guessed or written by AI.
const q = require('../../queries/restaurantInsightQueries');
const { forecast } = require('./forecast');
const { readThemes } = require('./reviews');

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const percent = (now, before) => (before ? Math.round((now / before - 1) * 100) : null);
const clock = (hour) => `${((hour + 11) % 12) + 1} ${hour % 24 < 12 ? 'AM' : 'PM'}`;

/** rising, falling, unsold or steady. Small numbers move by chance, so a few portions more mean nothing. */
const judge = (d) => {
  if (d.sold === 0) return d.days_on_menu >= 14 && d.available ? 'unsold' : 'steady';
  const difference = d.sold - d.sold_before;
  const clear = Math.abs(difference) >= Math.max(5, 2 * Math.sqrt(d.sold + d.sold_before));
  return clear ? (difference > 0 ? 'rising' : 'falling') : 'steady';
};

const getDishes = async (id, days) => (await q.getDishes(id, days)).map((d) => ({ ...d, change: percent(d.sold, d.sold_before), trend: judge(d) }));

const getBusy = async (id, days) => {
  const hours = await q.getHours(id, days);
  const total = (key) => hours.reduce((sum, h) => ({ ...sum, [h[key]]: (sum[h[key]] ?? 0) + h.orders }), {});
  const top = (counts) => Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
  const [hour, day] = [top(total('hour')), top(total('weekday'))];
  return { hours, busiest_hour: hour ? Number(hour[0]) : null, busiest_day: day ? DAYS[day[0]] : null };
};

const getForecast = async (id) => forecast(await q.getDailyOrders(id));
const getThemes = async (id, days) => { const reviews = await q.getReviewTexts(id, days); return { reviews: reviews.length, average: reviews.length ? Number((reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1)) : null, themes: readThemes(reviews) }; };

const getInsights = async (id, days) => {
  const [totals, returning, dishes, busy, next, feedback] = await Promise.all([
    q.getTotals(id, days), q.getReturning(id, days), getDishes(id, days), getBusy(id, days), getForecast(id), getThemes(id, Math.max(days, 90)),
  ]);
  return { days, totals: { ...totals, returning, change: percent(Number(totals.revenue), Number(totals.revenue_before)) }, dishes, busy, forecast: next, feedback };
};

/** The most useful points in words, made by rules. AI may say it better, but never with other numbers. */
const describe = ({ totals, dishes, busy, forecast: next, feedback }) => {
  const points = [];
  const add = (kind, text) => points.push({ kind, text });
  if (!totals.orders) return [{ kind: 'note', text: 'No orders in this period yet. Once there are some, you see here what sells and when.' }];
  const money = Number(totals.revenue).toLocaleString('en', { maximumFractionDigits: 0 });
  add(totals.change >= 5 ? 'good' : totals.change <= -5 ? 'act' : 'note', totals.change === null ? `You sold for ${money} Br in ${totals.orders} orders.` : `You sold for ${money} Br in ${totals.orders} orders, ${totals.change === 0 ? 'the same as' : `${Math.abs(totals.change)}% ${totals.change > 0 ? 'more' : 'less'} than`} in the period before.`);
  const [rising, falling, unsold] = ['rising', 'falling', 'unsold'].map((t) => dishes.filter((d) => d.trend === t));
  if (rising[0]) add('good', `${rising[0].name} is selling more: ${rising[0].sold} portions, before that ${rising[0].sold_before}.`);
  if (falling[0]) add('act', `${falling[0].name} is selling less: ${falling[0].sold} portions, before that ${falling[0].sold_before}.`);
  if (unsold.length) add('act', `${unsold.slice(0, 3).map((d) => d.name).join(', ')} sold nothing. A better photo, another price or leaving ${unsold.length === 1 ? 'it' : 'them'} out could help.`);
  if (busy.busiest_hour !== null && totals.orders >= 10) add('note', `Most orders come around ${clock(busy.busiest_hour)}, and ${busy.busiest_day} is the busiest day.`);
  const worst = feedback.themes.filter((t) => t.bad >= 2 && t.bad > t.good).sort((a, b) => b.bad - a.bad)[0];
  if (worst) add('act', `${worst.bad} guests were unhappy about ${worst.theme.toLowerCase()}. One wrote: "${worst.bad_quote}"`);
  if (next) { const best = [...next.days].sort((a, b) => b.expected - a.expected)[0]; add('note', `Expect about ${next.days.reduce((s, d) => s + d.expected, 0)} orders in the next 7 days, most on ${DAYS[new Date(`${best.date}T12:00:00`).getDay()]}.`); }
  if (totals.cancelled >= 3 && totals.cancelled / (totals.orders + totals.cancelled) > 0.08) add('act', `${totals.cancelled} orders were cancelled. That is more than usual for a restaurant that can keep up.`);
  return points;
};

module.exports = { getInsights, getDishes, getBusy, getForecast, getThemes, describe, DAYS, clock };
