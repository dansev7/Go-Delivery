// queries/menuItemQueries.js
const { query } = require('../config/db');

// Create a new menu item
const createMenuItem = async (name, price, restaurantId, description, image, category, availabilityStatus, options = []) => {
  const result = await query(
    'INSERT INTO MenuItems (name, price, restaurant_id, description, image, category, availability_status, options) VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *',
    [name, price, restaurantId, description, image, category, availabilityStatus, JSON.stringify(options)]
  );
  return result.rows[0];
};

// Get a menu item by ID
const getMenuItemById = async (id) => {
  const result = await query('SELECT * FROM MenuItems WHERE menu_item_id = $1 AND deleted_at IS NULL', [id]);
  return result.rows[0];
};

// Update menu item details. The photo and availability stay as they are when omitted.
const updateMenuItem = async (id, updates) => {
  const { name, price, description, image, category, availabilityStatus } = updates;
  const result = await query(
    `UPDATE MenuItems SET name = $1, price = $2, description = $3, image = COALESCE($4, image), category = $5,
       availability_status = COALESCE($6, availability_status), options = COALESCE($8, options), updated_at = CURRENT_TIMESTAMP
     WHERE menu_item_id = $7 RETURNING *`,
    [name, price, description, image || null, category, availabilityStatus, id, updates.options ? JSON.stringify(updates.options) : null]
  );
  return result.rows[0];
};

// Take a dish off the menu for good. The row stays, because past orders mention it.
const deleteMenuItem = async (id) => {
  const result = await query(
    'UPDATE MenuItems SET deleted_at = CURRENT_TIMESTAMP, availability_status = false WHERE menu_item_id = $1 RETURNING *',
    [id]
  );
  return result.rows[0];
};

// List menu items by restaurant ID
const listMenuItemsByRestaurant = async (restaurantId, { onlyAvailable = false } = {}) => {
  const listed = `m.restaurant_id = $1 AND m.deleted_at IS NULL`;
  const result = onlyAvailable
    ? await query(`SELECT m.* FROM MenuItems m WHERE ${listed} AND m.availability_status IS NOT FALSE ORDER BY m.menu_item_id`, [restaurantId])
    : await query(
      `SELECT m.*, COALESCE(s.sold, 0) AS sold
       FROM MenuItems m
       LEFT JOIN (SELECT oi.menu_item_id, SUM(oi.quantity)::int AS sold
                  FROM Orders o JOIN OrderItems oi USING (order_id)
                  WHERE o.restaurant_id = $1 AND o.placed AND o.order_status <> 'cancelled' AND o.order_time >= CURRENT_DATE - 29
                  GROUP BY oi.menu_item_id) s USING (menu_item_id)
       WHERE ${listed} ORDER BY m.menu_item_id`,
      [restaurantId]
    );
  return result.rows;
};

// Get the manager_id for a restaurant by restaurant_id
const getManagerIdByRestaurantId = async (restaurantId) => {
  const result = await query('SELECT manager_id FROM Restaurants WHERE restaurant_id = $1', [restaurantId]);
  return result.rows[0]?.manager_id;
};

module.exports = {
  createMenuItem,
  getMenuItemById,
  updateMenuItem,
  deleteMenuItem,
  listMenuItemsByRestaurant,
  getManagerIdByRestaurantId
};
