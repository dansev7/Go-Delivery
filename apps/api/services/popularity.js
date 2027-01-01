// How often each dish was sold in the last 30 days. Counted at most every five minutes, because many pages want it.
const { query } = require('../config/db');
const { remember } = require('../utils/remember');

/** A map from dish to portions sold */
const getSold = remember(async () => {
  const { rows } = await query(
    `SELECT oi.menu_item_id, SUM(oi.quantity)::int AS sold FROM Orders o JOIN OrderItems oi USING (order_id)
     WHERE o.placed AND o.order_status <> 'cancelled' AND o.order_time >= CURRENT_DATE - 29 GROUP BY 1`
  );
  return new Map(rows.map((r) => [r.menu_item_id, r.sold]));
}, 5 * 60 * 1000);

module.exports = { getSold };
