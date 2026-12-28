// What the owner can change without a programmer. Money rules start neutral:
// nothing is charged or kept until somebody at the office decides it.
const { query } = require('../config/db');

const amount = (max) => (v) => Number.isFinite(v) && v >= 0 && v <= max && Math.round(v * 100) === Number((v * 100).toFixed(6));
const SETTINGS = {
  customer_fee: { default: 0, valid: amount(10000), says: 'The delivery fee must be an amount from 0 to 10,000 birr' },
  rider_fee: { default: Number(process.env.DELIVERY_FEE) || 25, valid: amount(10000), says: 'The rider pay must be an amount from 0 to 10,000 birr' },
  commission_percent: { default: 0, valid: amount(50), says: 'The commission must be from 0 to 50 percent' },
  min_order: { default: 0, valid: amount(100000), says: 'The smallest order must be an amount from 0 to 100,000 birr' },
  cash_enabled: { default: false, valid: (v) => typeof v === 'boolean', says: 'Cash is either on or off' },
  cash_limit: { default: 2000, valid: amount(100000), says: 'The largest cash order must be an amount from 0 to 100,000 birr' },
};

const getSettings = async (db = { query }) => {
  const { rows } = await db.query('SELECT key, value FROM Settings');
  const saved = Object.fromEntries(rows.map((r) => [r.key, r.value]));
  return Object.fromEntries(Object.entries(SETTINGS).map(([key, s]) => [key, saved[key] ?? s.default]));
};

/** Returns what is wrong, or null after saving */
const saveSettings = async (changes, userId) => {
  const entries = Object.entries(changes ?? {});
  if (!entries.length) return 'Nothing to change';
  for (const [key, value] of entries) {
    if (!Object.hasOwn(SETTINGS, key)) return `Unknown setting: ${key}`;
    if (!SETTINGS[key].valid(value)) return SETTINGS[key].says;
  }
  await query(
    `INSERT INTO Settings (key, value, updated_by) SELECT key, value::jsonb, $3 FROM UNNEST($1::text[], $2::text[]) AS s(key, value)
     ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_by = $3, updated_at = CURRENT_TIMESTAMP`,
    [entries.map(([key]) => key), entries.map(([, value]) => JSON.stringify(value)), userId]
  );
  return null;
};

module.exports = { getSettings, saveSettings };
