// How often each dish was sold in the last 30 days. Counted at most every five minutes, because many pages want it.
const { query } = require('../config/db');

const KEEP = 5 * 60 * 1000;
let counted = { at: 0, sold: new Map() };
let counting = null;

const count = async () => {
  const { rows } = await query(
    `SELECT oi.menu_item_id, SUM(oi.quantity)::int AS sold FROM Orders o JOIN OrderItems oi USING (order_id)
     WHERE o.placed AND o.order_status <> 'cancelled' AND o.order_time >= CURRENT_DATE - 29 GROUP BY 1`
  );
  counted = { at: Date.now(), sold: new Map(rows.map((r) => [r.menu_item_id, r.sold])) };
  return counted.sold;
};

/** A map from dish to portions sold */
const getSold = () => {
  if (Date.now() - counted.at < KEEP) return Promise.resolve(counted.sold);
  counting ??= count().finally(() => { counting = null; }); // many visitors, one count
  return counting;
};

module.exports = { getSold };
