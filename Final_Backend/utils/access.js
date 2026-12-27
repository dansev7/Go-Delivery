// Who may see or change what. Role checks live in roleMiddleware; these
// helpers answer questions about ownership of a specific record.
const { query } = require('../config/db');

const isAdmin = (user) => user.role === 'admin' || Boolean(user.is_platform_admin);

const managesRestaurant = async (user, restaurantId) => {
  const { rowCount } = await query(
    'SELECT 1 FROM Restaurants WHERE restaurant_id = $1 AND manager_id = $2',
    [restaurantId, user.userId]
  );
  return rowCount > 0;
};

// Customers see their own orders, riders the ones assigned to them, managers
// the ones placed at their restaurant and admins everything.
const canAccessOrder = async (user, order) =>
  isAdmin(user) ||
  order.customer_id === user.userId ||
  order.rider_id === user.userId ||
  managesRestaurant(user, order.restaurant_id);

const forbidden = (res, message = 'You do not have access to this resource') =>
  res.status(403).json({ message });

// Route guard: the id in the URL must be the signed-in user's, unless admin
const selfOrAdmin = (param) => (req, res, next) =>
  isAdmin(req.user) || Number(req.params[param]) === req.user.userId ? next() : forbidden(res);

// Route guard: numeric ids only, so bad input is a 400 instead of a database error
const numericParams = (...names) => (req, res, next) =>
  names.every((name) => /^\d{1,9}$/.test(req.params[name]))
    ? next()
    : res.status(400).json({ message: 'Invalid id' });

module.exports = { isAdmin, managesRestaurant, canAccessOrder, forbidden, selfOrAdmin, numericParams };
