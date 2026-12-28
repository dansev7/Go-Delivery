// Where the money of a period came from and who gets it. An order counts on the day it was placed.
const { query } = require('../config/db');

const PERIOD = `o.placed AND o.order_time >= CURRENT_DATE - $1::int + 1`;
const DONE = "o.order_status <> 'cancelled'";

const getMoney = async (days) => {
  const [totals, restaurants, riders, extras] = await Promise.all([
    query(
      `SELECT
         COALESCE(SUM(total_price) FILTER (WHERE ${DONE} AND payment_method = 'chapa'), 0) AS online,
         COALESCE(SUM(total_price) FILTER (WHERE ${DONE} AND payment_method = 'cash'), 0) AS cash,
         COALESCE(SUM(total_price) FILTER (WHERE payment_status = 'refunded'), 0) AS refunded,
         COALESCE(SUM(total_price) FILTER (WHERE order_status = 'cancelled' AND payment_status = 'paid'), 0) AS to_refund,
         COALESCE(SUM(food_price - commission) FILTER (WHERE ${DONE}), 0) AS for_restaurants,
         COALESCE(SUM(delivery_fee) FILTER (WHERE ${DONE}), 0) AS for_riders,
         COALESCE(SUM(commission) FILTER (WHERE ${DONE}), 0) AS commission,
         COALESCE(SUM(customer_fee) FILTER (WHERE ${DONE}), 0) AS customer_fees,
         COALESCE(SUM(discount) FILTER (WHERE ${DONE}), 0) AS discounts
       FROM Orders o WHERE ${PERIOD}`,
      [days]
    ),
    query(
      `SELECT r.restaurant_id, r.name, r.phone_number, COUNT(*)::int AS orders, SUM(o.food_price) AS food,
         SUM(o.commission) AS commission, SUM(o.food_price - o.commission) AS payout
       FROM Orders o JOIN Restaurants r USING (restaurant_id)
       WHERE ${PERIOD} AND ${DONE} GROUP BY r.restaurant_id ORDER BY payout DESC`,
      [days]
    ),
    // Cash that was never handed in stays on the list, however long ago it was
    query(
      `SELECT u.user_id AS rider_id, u.name, u.phone_number,
         COUNT(*) FILTER (WHERE o.order_time >= CURRENT_DATE - $1::int + 1)::int AS deliveries,
         COALESCE(SUM(o.delivery_fee) FILTER (WHERE o.order_time >= CURRENT_DATE - $1::int + 1), 0) AS earned,
         COALESCE(SUM(o.total_price) FILTER (WHERE o.payment_method = 'cash' AND o.cash_received_at IS NULL), 0) AS cash_held
       FROM Orders o JOIN Users u ON u.user_id = o.rider_id
       WHERE o.order_status = 'delivered' AND (o.order_time >= CURRENT_DATE - $1::int + 1 OR (o.payment_method = 'cash' AND o.cash_received_at IS NULL))
       GROUP BY u.user_id ORDER BY cash_held DESC, earned DESC`,
      [days]
    ),
    // Customers who paid twice for one order, until Chapa confirmed that the second payment went back
    query(
      `SELECT p.reference, p.order_id, p.amount, p.refund_status, u.name AS customer_name, u.phone_number AS customer_phone
       FROM Payments p JOIN Orders o USING (order_id) JOIN Users u ON u.user_id = o.customer_id
       WHERE p.status = 'extra' AND p.refund_status IS DISTINCT FROM 'refunded' ORDER BY p.created_at`
    ),
  ]);
  return { ...totals.rows[0], restaurants: restaurants.rows, riders: riders.rows, paid_twice: extras.rows };
};

/**
 * The rider handed in their cash. `expected` is the amount the office saw and counted: when the rider
 * delivered another order meanwhile, nothing is recorded and the new amount is returned.
 */
const receiveCash = async (riderId, expected) => {
  const { rows: [{ held, matches }] } = await query(
    `WITH open AS (
       SELECT order_id, total_price FROM Orders
       WHERE rider_id = $1 AND payment_method = 'cash' AND order_status = 'delivered' AND cash_received_at IS NULL FOR UPDATE
     ), held AS (SELECT COALESCE(SUM(total_price), 0) AS held FROM open),
     done AS (
       UPDATE Orders SET cash_received_at = CURRENT_TIMESTAMP
       WHERE order_id IN (SELECT order_id FROM open) AND (SELECT held FROM held) = $2::numeric
     )
     SELECT held, held = $2::numeric AS matches FROM held`,
    [riderId, expected]
  );
  return { held, matches };
};

module.exports = { getMoney, receiveCash };
