// What the admin dashboard shows across all restaurants
const { query } = require('../config/db');

// Why somebody at the office should look at an order. The first match counts.
const PROBLEM = `CASE
  WHEN o.payment_status = 'paid' AND o.order_status = 'cancelled' THEN
    CASE WHEN o.refund_status IN ('initiated', 'processing') THEN NULL ELSE 'refund' END -- nothing to do while Chapa works on it
  WHEN NOT o.placed THEN NULL
  WHEN o.order_status = 'pending' AND COALESCE(o.paid_at, o.order_time) < LOCALTIMESTAMP - INTERVAL '5 minutes' THEN 'not_accepted'
  WHEN o.order_status IN ('confirmed', 'preparing', 'ready') AND o.rider_id IS NULL
    AND COALESCE(o.confirmed_at, o.order_time) < LOCALTIMESTAMP - INTERVAL '15 minutes' THEN 'no_rider'
  WHEN o.order_status IN ('confirmed', 'preparing', 'ready', 'on_the_way') AND o.promised_at < LOCALTIMESTAMP THEN 'late'
END`;

// The only orders that can be a problem. The index idx_orders_open has the same condition, word for word.
const UNFINISHED = `(order_status IN ('pending', 'confirmed', 'preparing', 'ready', 'on_the_way')
       OR (order_status = 'cancelled' AND payment_status = 'paid'))`;

const STATES = {
  all: 'TRUE',
  problem: `${UNFINISHED} AND problem IS NOT NULL`,
  active: `${UNFINISHED} AND placed AND order_status IN ('pending', 'confirmed', 'preparing', 'ready', 'on_the_way')`,
  delivered: "order_status = 'delivered'",
  cancelled: "order_status = 'cancelled'",
  unpaid: "NOT placed AND order_status <> 'cancelled'",
};

// Orders of every restaurant, newest first. `search` is an order number, or part of a customer's or restaurant's name.
const listOrders = async ({ state = 'all', search = '', before = null, limit = 50 } = {}) => {
  const { rows } = await query(
    `SELECT * FROM (
       SELECT o.*, ${PROBLEM} AS problem, r.name AS restaurant_name, r.phone_number AS restaurant_phone,
         c.name AS customer_name, c.phone_number AS customer_phone, u.name AS rider_name, u.phone_number AS rider_phone,
         (SELECT JSON_AGG(JSON_BUILD_OBJECT('name', m.name, 'quantity', oi.quantity, 'price', oi.price, 'options', oi.options, 'note', oi.note) ORDER BY oi.order_item_id)
            FROM OrderItems oi JOIN MenuItems m USING (menu_item_id) WHERE oi.order_id = o.order_id) AS items
       FROM Orders o
       JOIN Restaurants r USING (restaurant_id)
       JOIN Users c ON c.user_id = o.customer_id
       LEFT JOIN Users u ON u.user_id = o.rider_id
     ) o
     WHERE ${STATES[state]} AND ($1::int IS NULL OR order_id < $1)
       AND ($2 = '' OR order_id::text = $2 OR STRPOS(LOWER(customer_name), LOWER($2)) > 0 OR STRPOS(LOWER(restaurant_name), LOWER($2)) > 0)
     ORDER BY order_id DESC LIMIT $3`,
    [before, search, limit]
  );
  return rows;
};

// The last `days` days, today included, next to the same number of days before
const getOverview = async (days) => {
  const totals = `
    COUNT(*) FILTER (WHERE order_status <> 'cancelled')::int AS orders,
    COALESCE(SUM(food_price) FILTER (WHERE order_status <> 'cancelled'), 0) AS revenue,
    COALESCE(SUM(commission + customer_fee - discount - delivery_fee) FILTER (WHERE order_status <> 'cancelled'), 0) AS result,
    COALESCE(SUM(delivery_fee) FILTER (WHERE order_status <> 'cancelled'), 0) AS fees,
    COUNT(*) FILTER (WHERE order_status = 'cancelled')::int AS cancelled,
    ROUND(EXTRACT(EPOCH FROM AVG(delivery_time - CASE payment_method WHEN 'cash' THEN order_time ELSE paid_at END) FILTER (WHERE order_status = 'delivered')) / 60)::int AS delivery_minutes`;
  const paid = "placed";
  const [now, before, perDay, restaurants, riders, problems, people] = await Promise.all([
    query(`SELECT ${totals} FROM Orders WHERE ${paid} AND order_time >= CURRENT_DATE - $1::int + 1`, [days]),
    query(
      `SELECT ${totals} FROM Orders WHERE ${paid}
         AND order_time >= CURRENT_DATE - 2 * $1::int + 1 AND order_time < CURRENT_DATE - $1::int + 1`,
      [days]
    ),
    query(
      `SELECT TO_CHAR(d, 'YYYY-MM-DD') AS date, COALESCE(o.orders, 0) AS orders, COALESCE(o.revenue, 0) AS revenue
       FROM GENERATE_SERIES(CURRENT_DATE - $1::int + 1, CURRENT_DATE, '1 day') AS d
       LEFT JOIN (SELECT order_time::date AS day, COUNT(*)::int AS orders, SUM(food_price) AS revenue FROM Orders
                  WHERE placed AND order_status <> 'cancelled' AND order_time >= CURRENT_DATE - $1::int + 1
                  GROUP BY 1) o ON o.day = d::date
       ORDER BY d`,
      [days]
    ),
    query(
      `SELECT r.restaurant_id, r.name, r.location, r.image, r.rating, r.rating_count,
         COUNT(o.order_id) FILTER (WHERE o.order_status <> 'cancelled')::int AS orders,
         COALESCE(SUM(o.food_price) FILTER (WHERE o.order_status <> 'cancelled'), 0) AS revenue,
         ROUND(EXTRACT(EPOCH FROM AVG(o.confirmed_at - CASE o.payment_method WHEN 'cash' THEN o.order_time ELSE o.paid_at END)) / 60)::int AS accept_minutes,
         ROUND(EXTRACT(EPOCH FROM AVG(o.delivery_time - CASE o.payment_method WHEN 'cash' THEN o.order_time ELSE o.paid_at END)) / 60)::int AS delivery_minutes
       FROM Restaurants r
       LEFT JOIN Orders o ON o.restaurant_id = r.restaurant_id AND o.${paid} AND o.order_time >= CURRENT_DATE - $1::int + 1
       WHERE r.deleted_at IS NULL
       GROUP BY r.restaurant_id ORDER BY orders DESC, r.name LIMIT 8`,
      [days]
    ),
    query(`SELECT COUNT(*) FILTER (WHERE busy)::int AS delivering,
             COUNT(*) FILTER (WHERE NOT busy AND status <> 'offline')::int AS free,
             COUNT(*) FILTER (WHERE NOT busy AND status = 'offline')::int AS off_duty
           FROM (SELECT status, EXISTS (SELECT 1 FROM Orders o WHERE o.rider_id = r.rider_id AND o.order_status IN ('confirmed', 'preparing', 'ready', 'on_the_way')) AS busy
                 FROM Riders r) r`),
    query(`SELECT COUNT(*)::int AS count FROM (SELECT ${PROBLEM} AS problem FROM Orders o WHERE ${UNFINISHED}) o WHERE problem IS NOT NULL`),
    query(`SELECT COUNT(*) FILTER (WHERE role = 'customer')::int AS customers,
             COUNT(*) FILTER (WHERE role = 'customer' AND created_at >= CURRENT_DATE - $1::int + 1)::int AS new_customers
           FROM Users WHERE status <> 'deleted'`, [days]),
  ]);
  return {
    ...now.rows[0], before: before.rows[0], days: perDay.rows, restaurants: restaurants.rows, riders: riders.rows[0],
    problems: problems.rows[0].count, ...people.rows[0],
  };
};

module.exports = { STATES, listOrders, getOverview };
