// queries/orderQueries.js
const { query, pool } = require('../config/db');

const DELIVERY_FEE = Number(process.env.DELIVERY_FEE) || 25;

// Function to get restaurant_id for a manager_id
const getRestaurantIdByManagerId = async (managerId) => {
  const result = await query(
    'SELECT restaurant_id FROM Restaurants WHERE manager_id = $1',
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
      `SELECT menu_item_id, price FROM MenuItems
       WHERE restaurant_id = $1 AND menu_item_id = ANY($2) AND availability_status IS NOT FALSE`,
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
// the same moment only one of them gets it.
const assignRiderToOrder = async (orderId, riderId) => {
  const result = await query(
    `UPDATE Orders SET rider_id = $1, order_status = 'on_the_way', updated_at = CURRENT_TIMESTAMP
     WHERE order_id = $2 AND rider_id IS NULL AND order_status = 'confirmed'
     RETURNING *`,
    [riderId, orderId]
  );
  return result.rows[0];
};

// Query to list all restaurants for admins
const listAllOrders = async () => {
  const result = await query('SELECT * FROM orders');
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

// List all orders for a customer
const listOrdersForCustomer = async (customerId) => {
  const result = await query('SELECT * FROM Orders WHERE customer_id = $1', [customerId]);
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

// Get orders by restaurant ID
const getOrdersByRestaurant = async (restaurantId) => {
  const result = await query('SELECT * FROM Orders WHERE restaurant_id = $1', [restaurantId]);
  return result.rows;
};

// Delete an order by ID
const deleteOrder = async (orderId) => {
  const result = await query('DELETE FROM Orders WHERE order_id = $1 RETURNING *', [orderId]);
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
