const {query} = require('../config/db'); // Import your database connection

// Function to get total orders
const getTotalOrders = async () => {
  const result = await query('SELECT COUNT(*) AS count FROM Orders');
  return parseInt(result.rows[0].count, 10);
};

// Function to get total users
const getTotalUsers = async () => {
  const result = await query('SELECT COUNT(*) AS count FROM Users');
  return parseInt(result.rows[0].count, 10);
};

// Function to get total restaurants
const getTotalRestaurants = async () => {
  const result = await query('SELECT COUNT(*) AS count FROM Restaurants');
  return parseInt(result.rows[0].count, 10);
};

// Function to get total categories
const getTotalCategories = async () => {
  const result = await query('SELECT COUNT(*) AS count FROM Categories');
  return parseInt(result.rows[0].count, 10);
};

// Controller function to handle the request
// Orders per month for the last 7 months, months without orders included
const getOrdersByMonth = async () => {
  const result = await query(`
    SELECT TO_CHAR(series.month, 'Mon YYYY') AS month, COUNT(o.order_id)::int AS total_orders
    FROM GENERATE_SERIES(
      DATE_TRUNC('month', CURRENT_DATE) - INTERVAL '6 months', DATE_TRUNC('month', CURRENT_DATE), '1 month'
    ) AS series(month)
    LEFT JOIN Orders o ON DATE_TRUNC('month', o.order_time) = series.month
    GROUP BY series.month
    ORDER BY series.month
  `);
  return result.rows;
};

const getUsersByRole = async () => {
  const result = await query(`
    SELECT CASE role WHEN 'platform_admin' THEN 'admin' ELSE role END AS role, COUNT(*)::int AS count
    FROM Users GROUP BY 1
  `);
  return result.rows;
};

const getStats = async (req, res) => {
  try {
    const totalOrders = await getTotalOrders();
    const totalUsers = await getTotalUsers();
    const totalRestaurants = await getTotalRestaurants();
    const totalCategories = await getTotalCategories();

    res.json({
      totalOrders,
      totalUsers,
      totalRestaurants,
      totalCategories,
      ordersByMonth: await getOrdersByMonth(),
      usersByRole: await getUsersByRole(),
    });
  } catch (error) {
    console.error('Error fetching statistics:', error);
    res.status(500).json({ error: 'Failed to fetch statistics' });
  }
};

module.exports = {
  getStats,
};
