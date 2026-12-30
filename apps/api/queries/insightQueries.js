// A customer's own habits, from their own orders
const { query } = require('../config/db');

const MINE = "o.customer_id = $1 AND o.placed AND o.order_status <> 'cancelled'";

const getCustomerInsights = async (userId) => {
  const [totals, months, places, kinds, hours] = await Promise.all([
    query(
      `SELECT COUNT(*)::int AS orders, COALESCE(SUM(total_price), 0) AS spent, COALESCE(ROUND(AVG(total_price), 2), 0) AS average, COALESCE(SUM(discount), 0) AS saved,
         COALESCE(SUM(total_price) FILTER (WHERE order_time >= DATE_TRUNC('month', LOCALTIMESTAMP)), 0) AS this_month,
         COALESCE(SUM(total_price) FILTER (WHERE order_time >= DATE_TRUNC('month', LOCALTIMESTAMP) - INTERVAL '1 month' AND order_time < DATE_TRUNC('month', LOCALTIMESTAMP)), 0) AS last_month
       FROM Orders o WHERE ${MINE}`, [userId]),
    query(
      `SELECT TO_CHAR(m, 'YYYY-MM') AS month, COALESCE(SUM(o.total_price), 0) AS spent, COUNT(o.order_id)::int AS orders
       FROM GENERATE_SERIES(DATE_TRUNC('month', LOCALTIMESTAMP) - INTERVAL '5 months', DATE_TRUNC('month', LOCALTIMESTAMP), '1 month') m
       LEFT JOIN Orders o ON ${MINE} AND DATE_TRUNC('month', o.order_time) = m GROUP BY m ORDER BY m`, [userId]),
    query(`SELECT r.restaurant_id, r.name, r.image, COUNT(*)::int AS orders, SUM(o.total_price) AS spent FROM Orders o JOIN Restaurants r USING (restaurant_id) WHERE ${MINE} GROUP BY 1 ORDER BY orders DESC, spent DESC LIMIT 5`, [userId]),
    query(
      `SELECT COALESCE(m.category, r.category, 'Other') AS name, SUM(oi.quantity)::int AS portions FROM Orders o JOIN OrderItems oi USING (order_id) JOIN MenuItems m USING (menu_item_id)
       JOIN Restaurants r ON r.restaurant_id = o.restaurant_id WHERE ${MINE} GROUP BY 1 ORDER BY portions DESC LIMIT 5`, [userId]),
    query(`SELECT EXTRACT(HOUR FROM order_time)::int AS hour, COUNT(*)::int AS orders FROM Orders o WHERE ${MINE} GROUP BY 1 ORDER BY orders DESC, hour LIMIT 1`, [userId]),
  ]);
  return { ...totals.rows[0], months: months.rows, restaurants: places.rows, kinds: kinds.rows, usual_hour: totals.rows[0].orders >= 3 ? hours.rows[0]?.hour ?? null : null };
};

module.exports = { getCustomerInsights };
