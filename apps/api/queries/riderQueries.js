const { query } = require('../config/db');

// Create or register a new rider
const createRider = async (riderId, vehicle_type, status, location) => {
  const result = await query(
    `INSERT INTO Riders (rider_id, vehicle_type, status, location, created_at, updated_at) 
     VALUES ($1, $2, $3, $4, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP) 
     RETURNING *`,
    [riderId, vehicle_type, status, location]
  );
  return result.rows[0];
};

// Get rider details by rider ID
const getRiderById = async (riderId) => {
  const result = await query(`
    SELECT r.rider_id, r.vehicle_type, r.status, r.location, r.current_orders, r.created_at, r.updated_at, u.name AS rider_name, u.phone_number AS rider_phone
    FROM Riders r
    JOIN Users u ON r.rider_id = u.user_id
    WHERE r.rider_id = $1 AND u.role = 'rider'
  `, [riderId]);
  
  return result.rows[0];
};


// Update rider's status and current orders
const updateRiderStatus = async (riderId, status, current_orders = 0) => {
  const result = await query(
    `UPDATE Riders SET status = $1, current_orders = $2, updated_at = CURRENT_TIMESTAMP 
     WHERE rider_id = $3 RETURNING *`,
    [status, current_orders, riderId]
  );
  return result.rows[0];
};

// Update a rider's details
const updateRider = async (riderId, vehicle_type, status, location) => {
  const result = await query(
    `UPDATE Riders SET vehicle_type = $1, status = $2, location = $3, updated_at = CURRENT_TIMESTAMP
     WHERE rider_id = $4 RETURNING *`,
    [vehicle_type, status, location, riderId]
  );
  return result.rows[0];
};

const savePosition = (riderId, latitude, longitude) => query(
  'UPDATE Riders SET latitude = $2, longitude = $3, position_at = CURRENT_TIMESTAMP WHERE rider_id = $1',
  [riderId, latitude, longitude]
);

// Cash from the door that the rider still has to hand in
const getCashHeld = async (riderId) => (await query(
  `SELECT COALESCE(SUM(total_price), 0) AS cash_held FROM Orders
   WHERE rider_id = $1 AND payment_method = 'cash' AND order_status = 'delivered' AND cash_received_at IS NULL`,
  [riderId]
)).rows[0].cash_held;

// Get all riders with their user details
const getAllRiders = async () => {
  const result = await query(`
    SELECT r.*, u.name AS rider_name, u.phone_number AS rider_phone, u.email AS rider_email, u.profile_picture AS rider_picture,
      (SELECT JSON_AGG(JSON_BUILD_OBJECT('order_id', o.order_id, 'address', o.delivery_address, 'order_status', o.order_status, 'promised_at', o.promised_at AT TIME ZONE CURRENT_SETTING('TimeZone')) ORDER BY o.order_id)
         FROM Orders o WHERE o.rider_id = r.rider_id AND o.order_status IN ('confirmed', 'preparing', 'ready', 'on_the_way')) AS delivering,
      (SELECT COUNT(*)::int FROM Orders o WHERE o.rider_id = r.rider_id AND o.order_status = 'delivered'
         AND o.delivery_time >= CURRENT_DATE - 29) AS delivered
    FROM Riders r
    JOIN Users u ON r.rider_id = u.user_id
    WHERE u.status IS DISTINCT FROM 'deleted'
    ORDER BY r.rider_id
  `);
  return result.rows;
};

const DELIVERY_COLUMNS = `
  o.order_id, o.order_status, o.delivery_address, o.delivery_fee, o.promised_at, o.picked_up_at, o.ready_at,
  o.payment_method, CASE WHEN o.payment_method = 'cash' THEN o.total_price END AS cash_to_collect,
  COALESCE(o.delivery_time, o.updated_at) AS delivered_at, o.updated_at,
  r.name AS restaurant_name, r.location AS restaurant_location, r.phone_number AS restaurant_phone,
  r.image AS restaurant_image, r.latitude, r.longitude,
  (SELECT COALESCE(SUM(oi.quantity), 0)::int FROM OrderItems oi WHERE oi.order_id = o.order_id) AS item_count,
  (SELECT STRING_AGG(oi.quantity || ' ' || mi.name, ', ' ORDER BY oi.order_item_id)
     FROM OrderItems oi JOIN MenuItems mi USING (menu_item_id) WHERE oi.order_id = o.order_id) AS item_summary`;

// Orders waiting for a rider, most urgent first. The customer's phone number is
// and note are left out: a rider gets them by accepting the order.
const getAvailableOrders = async (riderId) => {
  const { rows } = await query(`
    SELECT ${DELIVERY_COLUMNS}, u.name AS customer_name
    FROM Orders o
    JOIN Restaurants r USING (restaurant_id)
    JOIN Users u ON u.user_id = o.customer_id
    WHERE o.order_status IN ('confirmed', 'preparing', 'ready') AND o.placed AND o.rider_id IS NULL
      AND NOT EXISTS (SELECT 1 FROM SkippedDeliveries s WHERE s.rider_id = $1 AND s.order_id = o.order_id
        AND s.skipped_at > LOCALTIMESTAMP - INTERVAL '15 minutes') -- then it comes back: somebody has to bring it
    ORDER BY o.promised_at NULLS LAST, o.order_id
    LIMIT 100`, [riderId]);
  return rows;
};

// A rider's own orders with the given statuses, newest first, a page at a time. How to reach the
// customer is only there while the delivery lasts.
const getOrdersOfRider = async (riderId, statuses, { page = 1, size = 50 } = {}) => {
  // With one status the index already has the right order; a list would mean sorting everything the rider ever delivered
  const wanted = statuses.length === 1 ? '= ($2::text[])[1]' : '= ANY($2)';
  const { rows } = await query(`
    SELECT ${DELIVERY_COLUMNS}, u.name AS customer_name
      ${statuses.includes('delivered') ? '' : ', u.phone_number, o.note, o.latitude AS customer_latitude, o.longitude AS customer_longitude'}
    FROM Orders o
    JOIN Restaurants r USING (restaurant_id)
    JOIN Users u ON u.user_id = o.customer_id
    WHERE o.rider_id = $1 AND o.order_status ${wanted}
    ORDER BY COALESCE(o.delivery_time, o.updated_at) DESC, o.order_id DESC
    LIMIT $3 OFFSET $4`, [riderId, statuses, size, (page - 1) * size]);
  return rows;
};

/** Passes on a delivery that nobody has taken yet */
const skipOrder = (riderId, orderId) => query(
  `INSERT INTO SkippedDeliveries (rider_id, order_id) SELECT $1, order_id FROM Orders WHERE order_id = $2 AND rider_id IS NULL
   ON CONFLICT (rider_id, order_id) DO UPDATE SET skipped_at = CURRENT_TIMESTAMP`, [riderId, orderId]);

/** How a rider is doing: the last 30 days, and the best hours of the whole city */
const getStats = async (riderId) => {
  const [{ rows: [own] }, { rows: hours }] = await Promise.all([
    query(
      `SELECT COUNT(*)::int AS delivered, COUNT(*) FILTER (WHERE delivery_time <= promised_at)::int AS on_time,
         ROUND(EXTRACT(EPOCH FROM AVG(delivery_time - picked_up_at)) / 60)::int AS ride_minutes, COALESCE(ROUND(AVG(delivery_fee), 2), 0) AS average_fee,
         COUNT(DISTINCT delivery_time::date)::int AS days
       FROM Orders WHERE rider_id = $1 AND order_status = 'delivered' AND delivery_time >= CURRENT_DATE - 29`, [riderId]),
    // Not a promise, but where the work was
    query(
      `SELECT EXTRACT(HOUR FROM order_time)::int AS hour, COUNT(*)::int AS orders FROM Orders
       WHERE placed AND order_status <> 'cancelled' AND order_time >= CURRENT_DATE - 27 GROUP BY 1 ORDER BY 2 DESC LIMIT 3`),
  ]);
  return { ...own, busy_hours: hours.map((h) => h.hour).sort((a, b) => a - b) };
};

module.exports = {
  skipOrder,
  getStats,
  savePosition,
  getCashHeld,
  getAvailableOrders,
  getOrdersOfRider,
  updateRider,
  createRider,
  getRiderById,
  updateRiderStatus,
  getAllRiders,
};
