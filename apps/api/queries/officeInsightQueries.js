// The whole platform in facts, without names of customers
const { query } = require('../config/db');

/** Each of the last `n` days, today included */
const getDaily = async (n = 43) => (await query(
  // Counted per day first: comparing every day with every order takes seconds
  `SELECT TO_CHAR(d, 'YYYY-MM-DD') AS date, EXTRACT(DOW FROM d)::int AS weekday, COALESCE(orders, 0) AS orders, COALESCE(cancelled, 0) AS cancelled, COALESCE(sales, 0) AS sales, minutes
   FROM GENERATE_SERIES(CURRENT_DATE - $1::int + 1, CURRENT_DATE, '1 day') d
   LEFT JOIN (SELECT order_time::date AS day, COUNT(*) FILTER (WHERE order_status <> 'cancelled')::int AS orders, COUNT(*) FILTER (WHERE order_status = 'cancelled')::int AS cancelled,
                SUM(food_price) FILTER (WHERE order_status <> 'cancelled') AS sales,
                ROUND(EXTRACT(EPOCH FROM AVG(delivery_time - COALESCE(paid_at, order_time)) FILTER (WHERE order_status = 'delivered' AND payment_method = 'chapa')) / 60)::int AS minutes
              FROM Orders WHERE placed AND order_time >= CURRENT_DATE - $1::int + 1 GROUP BY 1) o ON o.day = d::date
   ORDER BY d`, [n])).rows;

/** Orders up to this time of the day, today and on the same weekday of the weeks before */
const getSoFar = async () => (await query(
  `SELECT (CURRENT_DATE - order_time::date) / 7 AS weeks_ago, COUNT(*)::int AS orders FROM Orders
   WHERE placed AND order_time >= CURRENT_DATE - 42 AND order_time::time <= LOCALTIME AND (CURRENT_DATE - order_time::date) % 7 = 0 GROUP BY 1`)).rows;

/** When the restaurant got the order. A cash order is paid at the door, long after that. */
const PLACED_AT = "CASE payment_method WHEN 'cash' THEN order_time ELSE COALESCE(paid_at, order_time) END";
const MINUTES = (from, to) => `ROUND(EXTRACT(EPOCH FROM AVG(${to} - ${from})) / 60)::int`;
/** How long each step takes. PERCENTILE would be fairer, an average is easier to explain. */
const getSteps = async (days) => (await query(
  `SELECT ${MINUTES(PLACED_AT, 'confirmed_at')} AS accept, ${MINUTES('confirmed_at', 'ready_at')} AS cook,
     ${MINUTES('confirmed_at', 'rider_accepted_at')} AS find_rider, ${MINUTES('COALESCE(ready_at, rider_accepted_at)', 'picked_up_at')} AS wait_for_pickup, ${MINUTES('picked_up_at', 'delivery_time')} AS ride,
     COUNT(*) FILTER (WHERE delivery_time > promised_at)::int AS late, COUNT(*)::int AS delivered
   FROM Orders WHERE order_status = 'delivered' AND order_time >= CURRENT_DATE - $1::int + 1`, [days])).rows[0];

const getRestaurants = async (days) => (await query(
  `SELECT r.name, COUNT(*) FILTER (WHERE order_status <> 'cancelled')::int AS orders, COALESCE(SUM(food_price) FILTER (WHERE order_status <> 'cancelled'), 0) AS sales,
     COUNT(*) FILTER (WHERE order_status = 'cancelled')::int AS cancelled, COUNT(*) FILTER (WHERE delivery_time > promised_at)::int AS late,
     COUNT(*) FILTER (WHERE order_status = 'delivered')::int AS delivered, ${MINUTES(PLACED_AT, 'confirmed_at')} AS accept_minutes, r.rating, r.rating_count
   FROM Orders o JOIN Restaurants r USING (restaurant_id) WHERE placed AND order_time >= CURRENT_DATE - $1::int + 1 GROUP BY r.restaurant_id ORDER BY orders DESC`, [days])).rows;

const getRiders = async (days) => (await query(
  `SELECT u.name, COUNT(*)::int AS delivered, COUNT(*) FILTER (WHERE delivery_time > promised_at)::int AS late, ${MINUTES('picked_up_at', 'delivery_time')} AS ride_minutes
   FROM Orders o JOIN Users u ON u.user_id = o.rider_id WHERE order_status = 'delivered' AND order_time >= CURRENT_DATE - $1::int + 1 GROUP BY u.user_id ORDER BY delivered DESC`, [days])).rows;

const getCancellations = async (days) => {
  const recent = "order_status = 'cancelled' AND placed AND order_time >= CURRENT_DATE - $1::int + 1";
  const [who, why, when] = await Promise.all([
    query(`SELECT COALESCE(cancelled_by, 'unknown') AS name, COUNT(*)::int AS orders FROM Orders WHERE ${recent} GROUP BY 1 ORDER BY 2 DESC`, [days]),
    query(`SELECT cancel_reason AS name, COUNT(*)::int AS orders FROM Orders WHERE ${recent} AND cancel_reason IS NOT NULL GROUP BY 1 ORDER BY 2 DESC LIMIT 6`, [days]),
    query(`SELECT EXTRACT(HOUR FROM order_time)::int AS hour, COUNT(*)::int AS orders FROM Orders WHERE ${recent} GROUP BY 1 ORDER BY 2 DESC LIMIT 3`, [days]),
  ]);
  return { by: who.rows, reasons: why.rows, hours: when.rows };
};

module.exports = { getDaily, getSoFar, getSteps, getRestaurants, getRiders, getCancellations };
