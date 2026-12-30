// An open line to a page: "order 73 changed". ?order=73 is not needed, everybody hears about their own orders only.
const express = require('express');
const { authMiddleware } = require('../middlewares/authMiddleware');
const { getRestaurantByManager } = require('../queries/restaurantQueries');
const { follow } = require('../services/live');
const { isAdmin } = require('../utils/access');
const { handle } = require('../utils/handle');

const router = express.Router();
router.get('/', authMiddleware, handle(async (req, res) => {
  const { userId, role } = req.user;
  if (isAdmin(req.user)) return follow(req, res, userId, () => true);
  if (role === 'restaurant_manager') {
    const mine = (await getRestaurantByManager(userId))?.restaurant_id;
    return follow(req, res, userId, (order) => order.restaurant_id === mine);
  }
  follow(req, res, userId, (order) => order.customer_id === userId || order.rider_id === userId);
}));

module.exports = router;
