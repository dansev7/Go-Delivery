// queries/orderQueries.js
const { query, pool } = require('../config/db');

const DELIVERY_FEE = Number(process.env.DELIVERY_FEE) || 25;

// Function to get restaurant_id for a manager_id
const getRestaurantIdByManagerId = async (managerId) => {
  const result = await query(
    'SELECT restaurant_id FROM Restaurants WHERE manager_id = $1 AND deleted_at IS NULL',
    [managerId]
  );
  return result.rows[0] ? result.rows[0].restaurant_id : null;
};

// Create an order with its items. Prices come from the menu, never from the client.
// Returns { error } when the items can't be ordered from this restaurant.
const createOrder = async (customerId, restaurantId, items, deliveryAddress) => {
  const quantities = new Map();
  for (const { menu_item_id, quantity } of items) {
    quantities.set(menu_item_id, (quantities.get(menu_item_id) || 0) + quantity);
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { rows: menu } = await client.query(
      `SELECT m.menu_item_id, m.price FROM MenuItems m JOIN Restaurants r USING (restaurant_id)
       WHERE m.restaurant_id = $1 AND m.menu_item_id = ANY($2) AND m.availability_status IS NOT FALSE
         AND m.deleted_at IS NULL AND r.deleted_at IS NULL`,
      [restaurantId, [...quantities.keys()]]
    );
    if (menu.length !== quantities.size) {
      await client.query('ROLLBACK');
      return { error: 'Some items are no longer available from this restaurant' };
    }

    const { rows: [order] } = await client.query(
      `INSERT INTO Orders (customer_id, restaurant_id, total_price, order_status, payment_status, delivery_address, delivery_fee)
       SELECT $1, $2, SUM(m.price * i.quantity), 'pending', 'pending', $3, $4
       FROM UNNEST($5::int[], $6::int[]) AS i(menu_item_id, quantity)
       JOIN MenuItems m USING (menu_item_id)
       RETURNING *`,
      [customerId, restaurantId, deliveryAddress, DELIVERY_FEE, [...quantities.keys()], [...quantities.values()]]
    );
    for (const { menu_item_id, price } of menu) {
      await client.query(
        'INSERT INTO OrderItems (order_id, menu_item_id, quantity, price) VALUES ($1, $2, $3, $4)',
        [order.order_id, menu_item_id, quantities.get(menu_item_id), price]
      );
    }
    await client.query('COMMIT');
    return { order };
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
};

// Give an order to a rider. A single statement, so when two riders accept at
// the same moment only one of them gets it. Food may still be cooking.
const assignRiderToOrder = async (orderId, riderId) => {
  const result = await query(
    `UPDATE Orders SET rider_id = $1, order_status = 'on_the_way', updated_at = CURRENT_TIMESTAMP
     WHERE order_id = $2 AND rider_id IS NULL AND order_status IN ('confirmed', 'preparing')
     RETURNING *`,
    [riderId, orderId]
  );
  return result.rows[0];
};

// Query to list all restaurants for admins
const listAllOrders = async () => {
  const result = await query('SELECT * FROM Orders ORDER BY order_id DESC');
  return result.rows;
};

// Get an order by ID
const getOrderById = async (orderId) => {
  const result = await query('SELECT * FROM Orders WHERE order_id = $1', [orderId]);
  return result.rows[0];
};

// Update an order's status, optionally only from certain current statuses
const updateOrderStatus = async (orderId, orderStatus, allowedFrom = null) => {
  const result = await query(
    `UPDATE Orders SET order_status = $1, updated_at = CURRENT_TIMESTAMP
     WHERE order_id = $2 AND ($3::text[] IS NULL OR order_status = ANY($3))
     RETURNING *`,
    [orderStatus, orderId, allowedFrom]
  );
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
    `SELECT s.*, u.name AS rider_name, u.phone_number AS rider_phone, rd.vehicle_type AS rider_vehicle
     FROM (${ORDER_SUMMARY} WHERE o.order_id = $1) s
     LEFT JOIN Riders rd ON rd.rider_id = s.rider_id
     LEFT JOIN Users u ON u.user_id = rd.rider_id`,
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

// List all orders for a rider
const listOrdersForRider = async (riderId) => {
  const result = await query('SELECT * FROM Orders WHERE rider_id = $1', [riderId]);
  return result.rows;
};

// Fetch all orders
const getAllOrders = async () => {
  const sql = `
    SELECT 
      orders.*,
      riders.rider_id
    FROM orders
    LEFT JOIN riders ON orders.rider_id = riders.rider_id
  `; // Left join to include rider info if assigned
  const result = await query(sql);
  return result.rows;
};

// A restaurant's orders, newest first, with what is in them and who brings them.
// `active` leaves only what the kitchen still has to follow; `before` continues a list.
const getOrdersByRestaurant = async (restaurantId, { active = false, before = null, limit = 100 } = {}) => {
  const result = await query(
    `SELECT s.*, c.name AS customer_name, u.name AS rider_name, u.phone_number AS rider_phone, rd.vehicle_type AS rider_vehicle,
       (SELECT JSON_AGG(JSON_BUILD_OBJECT('name', m.name, 'quantity', oi.quantity, 'price', oi.price) ORDER BY oi.order_item_id)
          FROM OrderItems oi JOIN MenuItems m USING (menu_item_id) WHERE oi.order_id = s.order_id) AS items
     FROM (${ORDER_SUMMARY} WHERE o.restaurant_id = $1
             AND (NOT $2 OR (o.payment_status = 'paid' AND o.order_status IN ('pending', 'confirmed', 'preparing', 'on_the_way')))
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

// Delete an order nobody has paid for. Paid orders are kept as records.
const deleteOrder = async (orderId) => {
  const result = await query(
    `DELETE FROM Orders WHERE order_id = $1 AND payment_status IN ('pending', 'failed')
       AND order_status IN ('pending', 'cancelled') RETURNING *`,
    [orderId]
  );
  return result.rows[0];
};

// Get orders by manager_id
const getOrdersByManagerId = async (managerId) => {
  const restaurantId = await getRestaurantIdByManagerId(managerId);
  if (!restaurantId) {
    throw new Error('No restaurant found for this manager');
  }
  return getOrdersByRestaurant(restaurantId);
};

// Query to get the Rider's active orders
const getRiderActiveOrdersQuery = async (riderId) => {
  try {
    const result = await query(
      `SELECT order_id, total_price, delivery_address, order_status, delivery_time
       FROM Orders 
       WHERE rider_id = $1 AND order_status IN ('on_the_way', 'pending', 'delivered')`,
      [riderId]
    );
    return result.rows;
  } catch (error) {
    console.error('Error fetching active orders:', error);
    throw error;
  }
};

// Query to update the order status for the rider
const updateOrderStatusQuery = async (orderId, riderId, newStatus) => {
  try {
    const result = await query(
      `UPDATE Orders 
       SET order_status = $1, updated_at = CURRENT_TIMESTAMP
       WHERE order_id = $2 AND rider_id = $3 AND order_status = 'on_the_way'`,
      [newStatus, orderId, riderId]
    );
    return result;
  } catch (error) {
    console.error('Error updating order status:', error);
    throw error;
  }
};

// Query to get the completed orders for the rider
const getCompletedOrdersQuery = async (riderId) => {
  try {
    const result = await query(
      `SELECT order_id, customer_id, restaurant_id, total_price, delivery_address, order_status, order_time, delivery_time
       FROM Orders
       WHERE rider_id = $1 AND order_status = 'delivered'
       ORDER BY delivery_time DESC`,
      [riderId]
    );
    return result.rows;
  } catch (error) {
    console.error('Error fetching completed orders:', error);
    throw error;
  }
};

module.exports = {
  createOrder,
  assignRiderToOrder,
  getOrderById,
  getOrderDetails,
  updateOrderStatus,
  updatePaymentStatus,
  listOrdersForCustomer,
  listOrdersForRider,
  getAllOrders,
  getOrdersByRestaurant,
  deleteOrder,
  getOrdersByManagerId,
  listAllOrders,
  getRiderActiveOrdersQuery,
  updateOrderStatusQuery,
  getCompletedOrdersQuery
};
