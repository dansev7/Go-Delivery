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
    `SELECT *, COALESCE(paused_until > LOCALTIMESTAMP, FALSE) AS paused FROM Restaurants WHERE deleted_at IS NULL AND ($1::int IS NULL OR manager_id = $1)
     ORDER BY restaurant_id`,
    [managerId]
  );
  return result.rows;
};

// How the last `days` days went, today included, and the same number of days before for comparison
const getSales = async (restaurantId, days) => {
  const totals = `
    COUNT(*) FILTER (WHERE order_status <> 'cancelled')::int AS orders,
    COALESCE(SUM(food_price) FILTER (WHERE order_status <> 'cancelled'), 0) AS revenue,
    COALESCE(SUM(commission) FILTER (WHERE order_status <> 'cancelled'), 0) AS commission,
    COUNT(*) FILTER (WHERE order_status = 'cancelled')::int AS cancelled,
    ROUND(EXTRACT(EPOCH FROM AVG(delivery_time - CASE payment_method WHEN 'cash' THEN order_time ELSE paid_at END) FILTER (WHERE order_status = 'delivered')) / 60)::int AS delivery_minutes`;
  const period = `restaurant_id = $1 AND placed`;
  const [now, before, perDay, dishes] = await Promise.all([
    query(`SELECT ${totals} FROM Orders WHERE ${period} AND order_time >= CURRENT_DATE - $2::int + 1`, [restaurantId, days]),
    query(
      `SELECT ${totals} FROM Orders WHERE ${period}
         AND order_time >= CURRENT_DATE - 2 * $2::int + 1 AND order_time < CURRENT_DATE - $2::int + 1`,
      [restaurantId, days]
    ),
    query(
      `SELECT TO_CHAR(d, 'YYYY-MM-DD') AS date, COALESCE(o.orders, 0) AS orders, COALESCE(o.revenue, 0) AS revenue
       FROM GENERATE_SERIES(CURRENT_DATE - $2::int + 1, CURRENT_DATE, '1 day') AS d
       LEFT JOIN (SELECT order_time::date AS day, COUNT(*)::int AS orders, SUM(food_price) AS revenue FROM Orders
                  WHERE restaurant_id = $1 AND placed AND order_status <> 'cancelled' AND order_time >= CURRENT_DATE - $2::int + 1
                  GROUP BY 1) o ON o.day = d::date
       ORDER BY d`,
      [restaurantId, days]
    ),
    query(
      `SELECT m.name, SUM(oi.quantity)::int AS sold
       FROM OrderItems oi JOIN Orders o USING (order_id) JOIN MenuItems m USING (menu_item_id)
       WHERE o.restaurant_id = $1 AND o.placed AND o.order_status <> 'cancelled'
         AND o.order_time >= CURRENT_DATE - $2::int + 1
       GROUP BY m.menu_item_id, m.name ORDER BY sold DESC, m.name LIMIT 6`,
      [restaurantId, days]
    ),
  ]);
  return { ...now.rows[0], before: before.rows[0], days: perDay.rows, dishes: dishes.rows };
};

/** No new orders for a while; 0 minutes opens again */
const pauseRestaurant = async (managerId, minutes) => (await query(
  `UPDATE Restaurants SET paused_until = CASE WHEN $2 > 0 THEN LOCALTIMESTAMP + make_interval(mins => $2) END
   WHERE manager_id = $1 AND deleted_at IS NULL RETURNING restaurant_id, paused_until`,
  [managerId, minutes]
)).rows[0];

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
  getRestaurantByManager,
  getSales,
  pauseRestaurant,
  updateRestaurantAdmin
};
