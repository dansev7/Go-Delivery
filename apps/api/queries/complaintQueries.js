const { query } = require('../config/db');

/** Only for an order of this customer that the restaurant had. Null when that is not so, or one is still open. */
const createComplaint = async (customerId, orderId, topic, message) => (await query(
  `INSERT INTO Complaints (order_id, customer_id, topic, message)
   SELECT order_id, customer_id, $3, $4 FROM Orders WHERE order_id = $1 AND customer_id = $2 AND placed AND order_time > CURRENT_DATE - 60
   ON CONFLICT DO NOTHING RETURNING *`, [orderId, customerId, topic, message])).rows[0];

const listOwn = async (customerId) => (await query(
  `SELECT c.complaint_id, c.order_id, c.topic, c.message, c.status, c.answer, c.solved_at, c.created_at, r.name AS restaurant_name
   FROM Complaints c JOIN Orders o USING (order_id) JOIN Restaurants r USING (restaurant_id) WHERE c.customer_id = $1 ORDER BY c.complaint_id DESC LIMIT 50`, [customerId])).rows;

const listComplaints = async (status, before) => (await query(
  `SELECT c.*, u.name AS customer_name, u.phone_number AS customer_phone, r.name AS restaurant_name, r.phone_number AS restaurant_phone, rider.name AS rider_name,
     o.total_price, o.order_status, o.payment_status, o.order_time, o.delivery_time, o.promised_at
   FROM Complaints c JOIN Orders o USING (order_id) JOIN Users u ON u.user_id = c.customer_id JOIN Restaurants r USING (restaurant_id) LEFT JOIN Users rider ON rider.user_id = o.rider_id
   WHERE c.status = $1 AND ($2::int IS NULL OR c.complaint_id < $2) ORDER BY c.complaint_id DESC LIMIT 30`, [status, before])).rows;

const solveComplaint = async (id, answer, userId) => (await query(
  `UPDATE Complaints SET status = 'solved', answer = $2, solved_by = $3, solved_at = CURRENT_TIMESTAMP WHERE complaint_id = $1 AND status = 'open' RETURNING *`, [id, answer, userId])).rows[0];

const countOpen = async () => (await query("SELECT COUNT(*)::int AS open FROM Complaints WHERE status = 'open'")).rows[0].open;

module.exports = { createComplaint, listOwn, listComplaints, solveComplaint, countOpen };
