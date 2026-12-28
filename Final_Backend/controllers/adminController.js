const { STATES, listOrders, getOverview } = require('../queries/adminQueries');
const { getMoney, receiveCash } = require('../queries/moneyQueries');
const { listPromos, createPromo, updatePromo } = require('../queries/promoQueries');
const { getReviews } = require('../queries/reviewQueries');
const { getSettings, saveSettings } = require('../services/settings');
const { RefundError, startRefund, refundExtra } = require('../services/refunds');

const PERIODS = [1, 7, 30, 90];

const overview = async (req, res) => {
  try {
    const days = Number(req.query.days ?? 7);
    if (!PERIODS.includes(days)) return res.status(400).json({ message: `days must be one of ${PERIODS.join(', ')}` });
    res.json(await getOverview(days));
  } catch (error) {
    console.error('admin overview:', error.message);
    res.status(500).json({ message: 'Error fetching the overview' });
  }
};

const orders = async (req, res) => {
  try {
    const { state = 'all', search = '' } = req.query;
    if (!Object.hasOwn(STATES, state) || typeof search !== 'string') return res.status(400).json({ message: 'Unknown filter' });
    res.json(await listOrders({ state, search: search.trim(), before: Number.parseInt(req.query.before, 10) || null }));
  } catch (error) {
    console.error('admin orders:', error.message);
    res.status(500).json({ message: 'Error fetching orders' });
  }
};

const refund = async (req, res) => {
  try {
    res.json(await startRefund(req.params.id));
  } catch (error) {
    if (error instanceof RefundError) return res.status(409).json({ message: error.message });
    console.error('refund:', error.message);
    res.status(500).json({ message: 'Error making the refund' });
  }
};

const handle = (work) => async (req, res) => {
  try {
    await work(req, res);
  } catch (error) {
    console.error(`admin ${req.method} ${req.route.path}:`, error.message);
    res.status(500).json({ message: 'Something went wrong. Please try again.' });
  }
};

const money = handle(async (req, res) => {
  const days = Number(req.query.days ?? 7);
  if (!PERIODS.includes(days)) return res.status(400).json({ message: `days must be one of ${PERIODS.join(', ')}` });
  res.json(await getMoney(days));
});

const cashReceived = handle(async (req, res) => {
  const { amount } = req.body;
  if (!Number.isFinite(amount) || amount <= 0) return res.status(400).json({ message: 'How much did you receive?' });
  const { held, matches } = await receiveCash(req.params.id, amount);
  if (!matches) return res.status(409).json({ message: `This rider holds ${Number(held)} Br now. Please count again.` });
  res.json({ received: held });
});

const refundPayment = handle(async (req, res) => {
  try {
    res.json(await refundExtra(req.params.reference));
  } catch (error) {
    if (!(error instanceof RefundError)) throw error;
    res.status(409).json({ message: error.message });
  }
});

const settings = handle(async (req, res) => res.json(await getSettings()));
const changeSettings = handle(async (req, res) => {
  const problem = await saveSettings(req.body, req.user.userId);
  if (problem) return res.status(400).json({ message: problem });
  res.json(await getSettings());
});

// Reads a promo code from a form. Returns { promo } or { error }.
const readPromo = (body, code) => {
  const number = (value) => (value === null || value === undefined || value === '' ? null : Number(value));
  const date = (value) => (value ? new Date(value) : null);
  const promo = {
    code: String(code ?? '').trim().toUpperCase(), percent: number(body.percent), amount: number(body.amount), max_discount: number(body.max_discount),
    min_order: number(body.min_order) ?? 0, starts_at: date(body.starts_at), ends_at: date(body.ends_at), max_uses: number(body.max_uses),
    per_customer: number(body.per_customer) ?? 1, active: body.active !== false,
  };
  const whole = (n) => n === null || (Number.isInteger(n) && n > 0 && n < 1e9);
  const price = (n) => n === null || (n > 0 && n <= 1000000);
  if (!/^[A-Z0-9]{3,20}$/.test(promo.code)) return { error: 'A code has 3 to 20 letters and numbers' };
  if ((promo.percent === null) === (promo.amount === null)) return { error: 'Give either a percentage or an amount' };
  if (promo.percent !== null && !(Number.isInteger(promo.percent) && promo.percent >= 1 && promo.percent <= 90)) return { error: 'The percentage must be from 1 to 90' };
  if (![promo.amount, promo.max_discount].every(price) || !(promo.min_order >= 0 && promo.min_order <= 1000000)) return { error: 'One of the amounts is not valid' };
  if (![promo.max_uses, promo.per_customer].every(whole)) return { error: 'The number of uses is not valid' };
  if ([promo.starts_at, promo.ends_at].some((d) => d && Number.isNaN(d.getTime()))) return { error: 'One of the dates is not valid' };
  if (promo.starts_at && promo.ends_at && promo.starts_at >= promo.ends_at) return { error: 'The code ends before it starts' };
  return { promo };
};
const promos = handle(async (req, res) => res.json(await listPromos()));
const addPromo = handle(async (req, res) => {
  const { promo, error } = readPromo(req.body, req.body.code);
  if (error) return res.status(400).json({ message: error });
  const saved = await createPromo(promo);
  if (!saved) return res.status(409).json({ message: 'This code already exists' });
  res.status(201).json(saved);
});
const changePromo = handle(async (req, res) => {
  const { promo, error } = readPromo(req.body, req.params.code);
  if (error) return res.status(400).json({ message: error });
  const saved = await updatePromo(promo);
  if (!saved) return res.status(404).json({ message: 'Code not found' });
  res.json(saved);
});

const reviews = handle(async (req, res) => {
  const { rating } = req.query;
  res.json(await getReviews(null, { rating: ['high', 'low'].includes(rating) ? rating : null, before: Number.parseInt(req.query.before, 10) || null }));
});

module.exports = { overview, orders, refund, money, cashReceived, refundPayment, settings, changeSettings, promos, addPromo, changePromo, reviews };
