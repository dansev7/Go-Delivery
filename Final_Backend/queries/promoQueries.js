const { query } = require('../config/db');

const listPromos = async () => (await query(
  `SELECT p.*, (p.ends_at IS NOT NULL AND p.ends_at <= LOCALTIMESTAMP) AS ended,
     COALESCE(o.uses, 0) AS uses, COALESCE(o.given, 0) AS given
   FROM PromoCodes p
   LEFT JOIN (SELECT promo_code, COUNT(*)::int AS uses, SUM(discount) AS given FROM Orders
              WHERE promo_code IS NOT NULL AND placed AND order_status <> 'cancelled' GROUP BY 1) o ON o.promo_code = p.code
   ORDER BY p.active DESC, p.created_at DESC`
)).rows;

const FIELDS = ['percent', 'amount', 'max_discount', 'min_order', 'starts_at', 'ends_at', 'max_uses', 'per_customer', 'active'];
const createPromo = async (promo) => (await query(
  `INSERT INTO PromoCodes (code, ${FIELDS.join(', ')}) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) ON CONFLICT DO NOTHING RETURNING *`,
  [promo.code, ...FIELDS.map((f) => promo[f])]
)).rows[0];
const updatePromo = async (promo) => (await query(
  `UPDATE PromoCodes SET ${FIELDS.map((f, i) => `${f} = $${i + 2}`).join(', ')} WHERE code = $1 RETURNING *`,
  [promo.code, ...FIELDS.map((f) => promo[f])]
)).rows[0];

module.exports = { listPromos, createPromo, updatePromo };
