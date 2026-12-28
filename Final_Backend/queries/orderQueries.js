// Reading orders. Placing and moving them is in services/ordering.js and services/orderFlow.js
const { query } = require('../config/db');




// Get an order by ID
const getOrderById = async (orderId) => {
  const result = await query('SELECT * FROM Orders WHERE order_id = $1', [orderId]);
  return result.rows[0];
};


// Update payment status
const updatePaymentStatus = async (orderId, paymentStatus) => {
  const result = await query(
    'UPDATE Orders SET payment_status = $1, updated_at = CURRENT_TIMESTAMP WHERE order_id = $2 RETURNING *',
    [paymentStatus, orderId]
  );
  return result.rows[0];
};

// One row per order with what the apps show about it
const ORDER_SUMMARY = `
  SELECT o.*, r.name AS restaurant_name, r.image AS restaurant_image, r.location AS restaurant_location,
    r.phone_number AS restaurant_phone,
    (SELECT COALESCE(SUM(oi.quantity), 0)::int FROM OrderItems oi WHERE oi.order_id = o.order_id) AS item_count,
    (SELECT STRING_AGG(oi.quantity || ' ' || mi.name, ', ' ORDER BY oi.order_item_id)
       FROM OrderItems oi JOIN MenuItems mi USING (menu_item_id) WHERE oi.order_id = o.order_id) AS item_summary
  FROM Orders o JOIN Restaurants r USING (restaurant_id)`;

// Everything about one order. The customer sees who is bringing it once a rider has it.
const getOrderDetails = async (orderId) => {
  const result = await query(
    `SELECT s.*, u.name AS rider_name, u.phone_number AS rider_phone, rd.vehicle_type AS rider_vehicle,
       -- where the food is, while it is moving and the position is fresh
       CASE WHEN live THEN rd.latitude END AS rider_latitude, CASE WHEN live THEN rd.longitude END AS rider_longitude
     FROM (${ORDER_SUMMARY} WHERE o.order_id = $1) s
     LEFT JOIN Riders rd ON rd.rider_id = s.rider_id
     LEFT JOIN Users u ON u.user_id = rd.rider_id
     CROSS JOIN LATERAL (SELECT s.order_status = 'on_the_way' AND rd.position_at > LOCALTIMESTAMP - INTERVAL '3 minutes' AS live) l`,
    [orderId]
  );
  return result.rows[0];
};

// List a customer's latest orders
const listOrdersForCustomer = async (customerId) => {
  const result = await query(
    `${ORDER_SUMMARY} WHERE o.customer_id = $1 ORDER BY o.order_id DESC LIMIT 100`,
    [customerId]
  );
  return result.rows;
};


// A restaurant's orders, newest first, with what is in them and who brings them.
// `active` leaves only what the kitchen still has to follow; `before` continues a list.
const getOrdersByRestaurant = async (restaurantId, { active = false, before = null, limit = 100 } = {}) => {
  const result = await query(
    `SELECT s.*, c.name AS customer_name, u.name AS rider_name, u.phone_number AS rider_phone, rd.vehicle_type AS rider_vehicle,
       (SELECT JSON_AGG(JSON_BUILD_OBJECT('name', m.name, 'quantity', oi.quantity, 'price', oi.price, 'options', oi.options, 'note', oi.note) ORDER BY oi.order_item_id)
          FROM OrderItems oi JOIN MenuItems m USING (menu_item_id) WHERE oi.order_id = s.order_id) AS items
     FROM (${ORDER_SUMMARY} WHERE o.restaurant_id = $1
             AND (NOT $2 OR (o.placed AND o.order_status IN ('pending', 'confirmed', 'preparing', 'ready', 'on_the_way')))
             AND ($3::int IS NULL OR o.order_id < $3)
           ORDER BY o.order_id DESC LIMIT $4) s
     JOIN Users c ON c.user_id = s.customer_id
     LEFT JOIN Riders rd ON rd.rider_id = s.rider_id
     LEFT JOIN Users u ON u.user_id = rd.rider_id
     ORDER BY s.order_id DESC`,
    [restaurantId, active, before, limit]
  );
  return result.rows;
};

// Delete an order nobody has paid for or started to pay for: that money could still arrive
const deleteOrder = async (orderId) => {
  const result = await query(
    `DELETE FROM Orders WHERE order_id = $1 AND NOT placed
       AND order_status IN ('pending', 'cancelled')
       AND NOT EXISTS (SELECT 1 FROM Payments p WHERE p.order_id = Orders.order_id) RETURNING *`,
    [orderId]
  );
  return result.rows[0];
};



module.exports = {
  getOrderById,
  getOrderDetails,
  updatePaymentStatus,
  listOrdersForCustomer,
  getOrdersByRestaurant,
  deleteOrder,
};
