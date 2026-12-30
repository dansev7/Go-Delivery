// Helps the office understand the platform. It explains; people decide. It has no way to change anything.
const q = require('../../queries/officeInsightQueries');
const { getMoney } = require('../../queries/moneyQueries');
const office = require('../insights/office');
const { ask, askOnce } = require('./ask');
const { text, list, oneOf, shape } = require('./shapes');

const RULES = `- Every number you write must be in the data you were given. Only simple sums, differences and percentages of those numbers are allowed.
- Say when the data does not answer the question. Small numbers move by chance.
- Judge fairly: name what the numbers show about a restaurant or rider, not what kind of people they are, and point out when there are too few orders to judge.
- Amounts are in Ethiopian birr, written like 1,200 Br. Plain words, short sentences, no markup.`;
const SYSTEM = `You help the office of Go Delivery, a food delivery platform in Addis Ababa, understand how the platform is doing.

Rules:
${RULES}
- Look at the data before you answer. Answer first, then at most two sentences on what a person could check or do.
- You cannot change anything and must not suggest that you did. Refunds, prices, accounts and blocking are decided by people on the pages Orders, Settings, People and Riders.
- You have no personal data of customers. If asked for it, say so.
- Questions that are not about running the platform: say in one sentence that you only help with that.
- Answer in the language of the question.`;
const ANSWER = shape({ reply: text('The answer'), next: list({ type: 'string' }, 'Up to 3 useful next questions') });
const PERIOD = { type: 'integer', enum: [7, 30, 90], description: 'How many days back, today included' };

const money = async (days) => { const m = await getMoney(days); const n = (k) => Number(m[k]); return { days, paid_online_birr: n('online'), paid_in_cash_birr: n('cash'), refunded_birr: n('refunded'), still_to_refund_birr: n('to_refund'), for_restaurants_birr: n('for_restaurants'), rider_pay_birr: n('for_riders'), commission_birr: n('commission'), delivery_fees_birr: n('customer_fees'), discounts_birr: n('discounts'), kept_birr: Math.round((n('commission') + n('customer_fees') - n('discounts') - n('for_riders')) * 100) / 100 }; };
const look = {
  days: ['Days', 'Orders, sales, cancellations and delivery time of each day of the last six weeks, and which days were unusual.', async () => { const daily = await q.getDaily(); return { daily, unusual: office.findOddDays(daily, await q.getSoFar()).map((o) => o.text) }; }],
  money: ['Money', 'What came in, what restaurants and riders get, and what the platform keeps.', money],
  restaurants: ['Restaurants', 'Orders, sales, cancellations, late deliveries, answering time and rating of each restaurant.', async (days) => ({ days, restaurants: (await q.getRestaurants(days)).slice(0, 40) })],
  riders: ['Riders', 'Deliveries, late ones and riding time of each rider.', async (days) => ({ days, riders: (await q.getRiders(days)).slice(0, 40) })],
  steps: ['Delivery steps', 'Average minutes of each step from order to door, with the time it should take.', async (days) => ({ days, ...office.readSteps(await q.getSteps(days)) })],
  cancellations: ['Cancellations', 'Who cancels, why and at which hours.', async (days) => ({ days, ...await q.getCancellations(days) })],
};
const tools = (looked) => Object.fromEntries(Object.entries(look).map(([name, [title, description, run]]) => [name, {
  description, input: name === 'days' ? shape({}) : shape({ days: PERIOD }), run: ({ days }) => { looked.add(title); return run(days); },
}]));

const NEXT = ['Was anything unusual this week?', 'Which step is the slowest?', 'Why are orders cancelled?', 'How much did we keep this month?'];
const br = (n) => `${Number(n).toLocaleString('en', { maximumFractionDigits: 0 })} Br`;
const builtIn = async (question, looked) => {
  const asked = question.toLowerCase();
  const days = /\b(today|week|7 days|weekly)\b/.test(asked) ? 7 : /\b(quarter|90|three months)\b/.test(asked) ? 90 : 30;
  const say = (key, reply, used) => { looked.add(look[key][0]); return { reply, next: NEXT.filter((n) => n !== used).slice(0, 3) }; };
  if (/cancel/.test(asked)) {
    const c = await q.getCancellations(days);
    const total = c.by.reduce((s, x) => s + x.orders, 0);
    return say('cancellations', total ? `${total} orders were cancelled in the last ${days} days: ${c.by.map((x) => `${x.orders} by ${x.name === 'unknown' ? 'somebody unknown' : `the ${x.name}`}`).join(', ')}.${c.reasons.length ? ` Reasons given: ${c.reasons.slice(0, 3).map((r) => `${r.name.toLowerCase()} (${r.orders})`).join(', ')}.` : ''}` : `No placed order was cancelled in the last ${days} days.`, NEXT[2]);
  }
  if (/slow|step|bottleneck|late|long|delay|time/.test(asked)) {
    const { steps, slowest } = office.readSteps(await q.getSteps(days));
    return say('steps', steps.length ? `${steps.map((s) => `${s.name}: ${s.minutes} min`).join('. ')}.${slowest ? ` Furthest over its aim: ${steps.find((s) => s.key === slowest).name.toLowerCase()}.` : ' Every step is within its aim.'}` : 'There are no deliveries in this period.', NEXT[1]);
  }
  if (/unusual|odd|anomal|strange|wrong|normal/.test(asked)) {
    const odd = office.findOddDays(await q.getDaily(), await q.getSoFar());
    return say('days', odd.length ? odd.slice(0, 4).map((o) => o.text).join(' ') : 'No. The last seven days look like the weeks before.', NEXT[0]);
  }
  if (/money|keep|kept|earn|revenue|profit|commission|sales|refund/.test(asked)) {
    const m = await money(days);
    return say('money', `In the last ${days} days ${br(m.paid_online_birr + m.paid_in_cash_birr)} came in. Restaurants get ${br(m.for_restaurants_birr)}, riders ${br(m.rider_pay_birr)}. ${m.kept_birr < 0 ? `It cost you ${br(-m.kept_birr)}` : `You keep ${br(m.kept_birr)}`}.`, NEXT[3]);
  }
  if (/rider|courier/.test(asked)) {
    const riders = (await q.getRiders(days)).slice(0, 3);
    return say('riders', riders.length ? `Most deliveries in ${days} days: ${riders.map((r) => `${r.name} (${r.delivered}, ${r.late} late)`).join(', ')}.` : 'There are no deliveries in this period.');
  }
  if (/restaurant|kitchen|order|best|top|how (is|are)/.test(asked)) {
    const places = (await q.getRestaurants(days)).slice(0, 3);
    return say('restaurants', places.length ? `Most orders in ${days} days: ${places.map((r) => `${r.name} (${r.orders}, ${br(r.sales)})`).join(', ')}.` : 'There are no orders in this period.');
  }
  return { reply: 'I can tell you about unusual days, slow steps, cancellations, money, restaurants and riders. Which one?', next: NEXT };
};

const askOffice = async (userId, messages) => {
  const looked = new Set();
  const answer = await ask(userId, { system: SYSTEM, messages, tools: tools(looked), schema: ANSWER }, {
    check: ({ reply, next }) => ({ reply: reply.slice(0, 1500), next: next.slice(0, 3) }),
    builtIn: () => { looked.clear(); return builtIn(messages.at(-1).content, looked); },
  });
  return { ...answer, looked_at: [...looked] };
};

const SUMMARY = `You sum up for the office of a food delivery platform what needs attention. You get facts that were calculated from orders.

Rules:
${RULES}
- Write 3 to 5 points, the most important first, at most 30 words each. "kind" is good for good news, act for something a person should check or do, note for the rest.`;
const POINTS = shape({ points: list(shape({ kind: oneOf(['good', 'act', 'note']), text: text('One point') }), '3 to 5 points') });
const summarizeOffice = (userId, facts) => askOnce(userId, 'office', facts, { system: SUMMARY, messages: [{ role: 'user', content: JSON.stringify(facts) }], schema: POINTS }, {
  check: ({ points }) => { if (!points.length) throw new Error('empty summary'); return { points: points.slice(0, 5) }; },
  builtIn: () => ({ points: office.describe(facts) }),
});

module.exports = { askOffice, summarizeOffice };
