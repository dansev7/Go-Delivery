
const { query } = require('../config/db');

// Get all order items with food image for a specific order
const getOrderItemsWithImage = async (orderId) => {
  const result = await query(
    `SELECT oi.order_item_id, oi.quantity, r.restaurant_id, oi.price, oi.options, oi.note, mi.name,mi.menu_item_id, mi.image
     FROM OrderItems oi
      JOIN Orders o ON oi.order_id = o.order_id
     JOIN MenuItems mi ON oi.menu_item_id = mi.menu_item_id
    JOIN Restaurants r ON o.restaurant_id = r.restaurant_id
     WHERE oi.order_id = $1`,
    [orderId]
  );
  return result.rows;
};

module.exports = {
  getOrderItemsWithImage,
};
