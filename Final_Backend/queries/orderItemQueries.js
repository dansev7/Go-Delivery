
const { query } = require('../config/db');

// Get all order items with food image for a specific order
const getOrderItemsWithImage = async (orderId) => {
  const result = await query(
    `SELECT oi.order_item_id, oi.quantity, r.restaurant_id, oi.price, mi.name,mi.menu_item_id, mi.image
     FROM OrderItems oi
      JOIN Orders o ON oi.order_id = o.order_id
     JOIN MenuItems mi ON oi.menu_item_id = mi.menu_item_id
    JOIN Restaurants r ON o.restaurant_id = r.restaurant_id
     WHERE oi.order_id = $1`,
    [orderId]
  );
  return result.rows;
};

// Get all order items for a specific customer
const getOrderItemsForCustomer = async (customerId) => {
  const result = await query(
    `SELECT 
  oi.order_item_id, oi.quantity, oi.price, oi.created_at, o.order_status, mi.name, mi.image,o.order_id, o.order_status, o.payment_status, 
  o.customer_id, r.image AS restaurant_image, r.name AS restaurant_name, SUM(oi.quantity) OVER (PARTITION BY o.order_id) AS total_quantity
  FROM OrderItems oi
    JOIN MenuItems mi ON oi.menu_item_id = mi.menu_item_id
    JOIN Orders o ON oi.order_id = o.order_id
    JOIN Restaurants r ON o.restaurant_id = r.restaurant_id
      WHERE o.customer_id = $1
      ORDER BY o.order_id DESC, oi.order_item_id
`,
    [customerId]
  );
  return result.rows;
};




// Get all order items for a specific restaurant
const getOrderItemsForRestaurant = async (restaurantId) => {
  const result = await query(
    `SELECT oi.order_item_id, oi.quantity, oi.price, mi.name, mi.image, o.total_price, o.order_status
     FROM OrderItems oi
     JOIN Orders o ON oi.order_id = o.order_id
     JOIN MenuItems mi ON oi.menu_item_id = mi.menu_item_id
     WHERE o.restaurant_id = $1`,
    [restaurantId]
  );
  return result.rows;
};

module.exports = {
  getOrderItemsWithImage,
  getOrderItemsForCustomer,
  getOrderItemsForRestaurant,
};
