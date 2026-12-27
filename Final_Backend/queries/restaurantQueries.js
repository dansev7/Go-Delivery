// queries/restaurantQueries.js
const { query } = require('../config/db');

// opening_hours is a JSONB column, but the panels submit free text such as
// "9:00-22:00". Pass JSON through and store plain text as a JSON string.
const toOpeningHoursJson = (value) => {
  if (value === undefined || value === null || value === '') return null;
  if (typeof value !== 'string') return JSON.stringify(value);
  try {
    JSON.parse(value);
    return value;
  } catch {
    return JSON.stringify(value);
  }
};

// Create a new restaurant
const createRestaurant = async (name, location, phone_number, image, logo, opening_hours, average_delivery_time, managerId, category, latitude, longitude) => {
  const result = await query(
    'INSERT INTO Restaurants (name, location, phone_number, image, logo, opening_hours, average_delivery_time, manager_id, category, latitude, longitude) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11) RETURNING *',
    [name, location, phone_number, image, logo, toOpeningHoursJson(opening_hours), average_delivery_time || null, managerId, category, latitude, longitude]
  );
  return result.rows[0];
};

// Get a restaurant by ID
const getRestaurantById = async (id) => {
  const result = await query('SELECT * FROM Restaurants WHERE manager_id = $1 AND deleted_at IS NULL', [id]);
  return result.rows[0];
};

const EDITABLE = ['name', 'location', 'phone_number', 'image', 'logo', 'opening_hours', 'average_delivery_time', 'category', 'latitude', 'longitude'];

// Update what was sent and leave the rest as it is
const updateWhere = async (column, id, updates) => {
  const fields = EDITABLE.filter((field) => updates[field] !== undefined);
  const values = fields.map((field) => (field === 'opening_hours' ? toOpeningHoursJson(updates[field]) : updates[field]));
  const set = fields.map((field, i) => `${field} = $${i + 2}, `).join('');
  const result = await query(
    `UPDATE Restaurants SET ${set}updated_at = CURRENT_TIMESTAMP WHERE ${column} = $1 AND deleted_at IS NULL RETURNING *`,
    [id, ...values]
  );
  return result.rows[0];
};
const updateRestaurantAdmin = (restaurantId, updates) => updateWhere('restaurant_id', restaurantId, updates);
const updateRestaurant = (managerId, updates) => updateWhere('manager_id', managerId, updates);

// Close a restaurant. Its past orders stay.
const deleteRestaurant = async (id) => {
  const result = await query(
    'UPDATE Restaurants SET deleted_at = CURRENT_TIMESTAMP WHERE restaurant_id = $1 AND deleted_at IS NULL RETURNING *',
    [id]
  );
  return result.rows[0];
};

// List restaurants (can add filtering by manager_id)
const listRestaurants = async (managerId = null) => {
  const result = await query(
    `SELECT * FROM Restaurants WHERE deleted_at IS NULL AND ($1::int IS NULL OR manager_id = $1)
     ORDER BY restaurant_id`,
    [managerId]
  );
  return result.rows;
};


  

  const getRestaurantIdByManager = async (managerId) => {
    const result = await query(
      'SELECT restaurant_id FROM Restaurants WHERE manager_id = $1 AND deleted_at IS NULL',
      [managerId]
    );
    
    if (result.rows.length === 0) {
      throw new Error('Restaurant not found for this manager');
    }
    
    return result.rows[0].restaurant_id;
  };
  

  // Get total orders for a specific restaurant
  const getTotalOrders = async (managerId) => {
    const restaurantId = await getRestaurantIdByManager(managerId);
  
    const result = await query(
      'SELECT COUNT(*) FROM Orders WHERE restaurant_id = $1',
      [restaurantId]
    );
    return parseInt(result.rows[0].count, 10);
  };
  

// Get pending orders for a specific restaurant
const getPendingOrders = async (managerId) => {
  const restaurantId = await getRestaurantIdByManager(managerId);

  const result = await query(
    'SELECT COUNT(*) FROM Orders WHERE order_status = $1 AND restaurant_id = $2',
    ['pending', restaurantId]
  );
  return parseInt(result.rows[0].count, 10);
};


// Get completed orders for a specific restaurant
const getCompletedOrders = async (managerId) => {
  const restaurantId = await getRestaurantIdByManager(managerId);

  const result = await query(
    'SELECT COUNT(*) FROM Orders WHERE order_status = $1 AND restaurant_id = $2',
    ['delivered', restaurantId]
  );
  return parseInt(result.rows[0].count, 10);
};

// Get Cancelled orders for a specific restaurant
const getCancelledOrders = async (managerId) => {
  const restaurantId = await getRestaurantIdByManager(managerId);

  const result = await query(
    'SELECT COUNT(*) FROM Orders WHERE order_status = $1 AND restaurant_id = $2',
    ['cancelled', restaurantId]
  );
  return parseInt(result.rows[0].count, 10);
};


// Get total revenue for a specific restaurant
const getTotalRevenue = async (managerId) => {
  const restaurantId = await getRestaurantIdByManager(managerId);

  const result = await query(
    "SELECT SUM(total_price) FROM Orders WHERE restaurant_id = $1 AND payment_status = 'paid' AND order_status <> 'cancelled'",
    [restaurantId]
  );
  return parseFloat(result.rows[0].sum || 0).toFixed(2); // Default to 0 if no orders found
};


// Get the most popular food items for a specific restaurant (based on order count)
const getPopularFood = async (managerId) => {
  const restaurantId = await getRestaurantIdByManager(managerId);
  const result = await query(`
    SELECT mi.name AS name, SUM(oi.quantity)::int AS value
    FROM OrderItems oi
    JOIN Orders o ON o.order_id = oi.order_id
    JOIN MenuItems mi ON oi.menu_item_id = mi.menu_item_id
    WHERE o.restaurant_id = $1 AND o.order_status <> 'cancelled'
    GROUP BY mi.menu_item_id, mi.name
    ORDER BY value DESC
    LIMIT 5
  `, [restaurantId]);
  return result.rows;
};

// Orders per day for the last 30 days, days without orders included
const getOrdersByDay = async (managerId) => {
  const restaurantId = await getRestaurantIdByManager(managerId);
  const result = await query(`
    SELECT TO_CHAR(series.day, 'DD Mon') AS day, COUNT(o.order_id)::int AS total_orders
    FROM GENERATE_SERIES(CURRENT_DATE - 29, CURRENT_DATE, '1 day') AS series(day)
    LEFT JOIN Orders o ON o.restaurant_id = $1 AND o.order_time::date = series.day::date
    GROUP BY series.day
    ORDER BY series.day
  `, [restaurantId]);
  return result.rows;
};

// How the last `days` days went, today included, and the same number of days before for comparison
const getSales = async (restaurantId, days) => {
  const totals = `
    COUNT(*) FILTER (WHERE order_status <> 'cancelled')::int AS orders,
    COALESCE(SUM(total_price) FILTER (WHERE order_status <> 'cancelled'), 0) AS revenue,
    COUNT(*) FILTER (WHERE order_status = 'cancelled')::int AS cancelled,
    ROUND(EXTRACT(EPOCH FROM AVG(delivery_time - paid_at) FILTER (WHERE order_status = 'delivered')) / 60)::int AS delivery_minutes`;
  const period = `restaurant_id = $1 AND payment_status IN ('paid', 'refunded')`;
  const [now, before, perDay, dishes] = await Promise.all([
    query(`SELECT ${totals} FROM Orders WHERE ${period} AND order_time >= CURRENT_DATE - $2::int + 1`, [restaurantId, days]),
    query(
      `SELECT ${totals} FROM Orders WHERE ${period}
         AND order_time >= CURRENT_DATE - 2 * $2::int + 1 AND order_time < CURRENT_DATE - $2::int + 1`,
      [restaurantId, days]
    ),
    query(
      `SELECT TO_CHAR(d, 'YYYY-MM-DD') AS date, COUNT(o.order_id)::int AS orders, COALESCE(SUM(o.total_price), 0) AS revenue
       FROM GENERATE_SERIES(CURRENT_DATE - $2::int + 1, CURRENT_DATE, '1 day') AS d
       LEFT JOIN Orders o ON o.restaurant_id = $1 AND o.payment_status = 'paid' AND o.order_status <> 'cancelled'
         AND o.order_time >= d AND o.order_time < d + INTERVAL '1 day'
       GROUP BY d ORDER BY d`,
      [restaurantId, days]
    ),
    query(
      `SELECT m.name, SUM(oi.quantity)::int AS sold
       FROM OrderItems oi JOIN Orders o USING (order_id) JOIN MenuItems m USING (menu_item_id)
       WHERE o.restaurant_id = $1 AND o.payment_status = 'paid' AND o.order_status <> 'cancelled'
         AND o.order_time >= CURRENT_DATE - $2::int + 1
       GROUP BY m.menu_item_id, m.name ORDER BY sold DESC, m.name LIMIT 6`,
      [restaurantId, days]
    ),
  ]);
  return { ...now.rows[0], before: before.rows[0], days: perDay.rows, dishes: dishes.rows };
};

const getRestaurantByManager = async (managerId) => {
  const result = await query('SELECT * FROM Restaurants WHERE manager_id = $1 AND deleted_at IS NULL', [managerId]);
  return result.rows[0]; // Return the first restaurant or undefined
};


  
module.exports = {
  createRestaurant,
  getRestaurantById,
  updateRestaurant,
  deleteRestaurant,
  listRestaurants,
  getTotalOrders,
  getPendingOrders,
  getCompletedOrders,
  getCancelledOrders,
  getTotalRevenue,
  getPopularFood,
  getOrdersByDay,
  getRestaurantByManager,
  getSales,
  updateRestaurantAdmin
};
