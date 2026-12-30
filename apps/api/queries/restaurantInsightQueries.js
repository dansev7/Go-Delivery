// Facts about one restaurant. Every query starts from its id, which comes from the login and never from the question.
const { query } = require('../config/db');

const SOLD = "o.restaurant_id = $1 AND o.placed AND o.order_status <> 'cancelled'";

/** Orders of each of the last `n` days, today not included */
const getDailyOrders = async (id, n = 63) => (await query(
  `SELECT TO_CHAR(d, 'YYYY-MM-DD') AS date, COALESCE(n, 0) AS orders
   FROM GENERATE_SERIES(CURRENT_DATE - $2::int, CURRENT_DATE - 1, '1 day') d
   LEFT JOIN (SELECT order_time::date AS day, COUNT(*)::int AS n FROM Orders o WHERE ${SOLD} AND order_time >= CURRENT_DATE - $2::int AND order_time < CURRENT_DATE GROUP BY 1) o ON o.day = d::date
   ORDER BY d`, [id, n])).rows;

/** Every dish on the menu with this period and the one before */
const getDishes = async (id, days) => (await query(
  `SELECT m.menu_item_id, m.name, m.price, m.image, m.availability_status IS NOT FALSE AS available, m.rating, m.rating_count, (CURRENT_DATE - m.created_at::date) AS days_on_menu,
     COALESCE(SUM(oi.quantity) FILTER (WHERE o.order_time >= CURRENT_DATE - $2::int + 1), 0)::int AS sold,
     COALESCE(SUM(oi.quantity) FILTER (WHERE o.order_time < CURRENT_DATE - $2::int + 1), 0)::int AS sold_before,
     COALESCE(SUM(oi.quantity * oi.price) FILTER (WHERE o.order_time >= CURRENT_DATE - $2::int + 1), 0) AS revenue
   FROM MenuItems m
   LEFT JOIN OrderItems oi USING (menu_item_id)
   LEFT JOIN Orders o ON o.order_id = oi.order_id AND ${SOLD} AND o.order_time >= CURRENT_DATE - 2 * $2::int + 1
   WHERE m.restaurant_id = $1 AND m.deleted_at IS NULL GROUP BY m.menu_item_id ORDER BY revenue DESC, m.menu_item_id`, [id, days])).rows;

/** Orders by weekday (0 is Sunday) and hour, as an average per week */
const getHours = async (id, days) => (await query(
  `SELECT EXTRACT(DOW FROM order_time)::int AS weekday, EXTRACT(HOUR FROM order_time)::int AS hour, COUNT(*)::int AS orders
   FROM Orders o WHERE ${SOLD} AND order_time >= CURRENT_DATE - $2::int + 1 GROUP BY 1, 2`, [id, days])).rows;

const getTotals = async (id, days) => (await query(
  `SELECT COUNT(*) FILTER (WHERE now AND NOT gone)::int AS orders, COUNT(*) FILTER (WHERE NOT now AND NOT gone)::int AS orders_before,
     COALESCE(SUM(food_price) FILTER (WHERE now AND NOT gone), 0) AS revenue, COALESCE(SUM(food_price) FILTER (WHERE NOT now AND NOT gone), 0) AS revenue_before,
     COUNT(*) FILTER (WHERE now AND gone)::int AS cancelled,
     ROUND(EXTRACT(EPOCH FROM AVG(confirmed_at - COALESCE(paid_at, order_time)) FILTER (WHERE now AND payment_method = 'chapa')) / 60)::int AS accept_minutes,
     ROUND(EXTRACT(EPOCH FROM AVG(ready_at - confirmed_at) FILTER (WHERE now)) / 60)::int AS cook_minutes,
     COUNT(DISTINCT customer_id) FILTER (WHERE now AND NOT gone)::int AS customers
   FROM (SELECT *, order_time >= CURRENT_DATE - $2::int + 1 AS now, order_status = 'cancelled' AS gone FROM Orders
         WHERE restaurant_id = $1 AND placed AND order_time >= CURRENT_DATE - 2 * $2::int + 1) o`, [id, days])).rows[0];

const getReturning = async (id, days) => (await query(
  `SELECT COUNT(*) FILTER (WHERE n > 1)::int AS returning FROM (SELECT customer_id, COUNT(*) AS n FROM Orders o WHERE ${SOLD} AND order_time >= CURRENT_DATE - $2::int + 1 GROUP BY 1) c`, [id, days])).rows[0].returning;

const getReviewTexts = async (id, days) => (await query(
  `SELECT rating, review_text, created_at FROM RatingsAndReviews WHERE restaurant_id = $1 AND created_at >= CURRENT_DATE - $2::int + 1 ORDER BY review_id DESC LIMIT 300`, [id, days])).rows;

module.exports = { getDailyOrders, getDishes, getHours, getTotals, getReturning, getReviewTexts };
