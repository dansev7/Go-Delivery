// routes/restaurantRoutes.js
const express = require('express');
const restaurantController = require('../controllers/restaurantController');
const {authMiddleware} = require('../middlewares/authMiddleware');
const { adminOnly, restaurantManagerOnly, adminOrRestaurantManager, checkRole } = require('../middlewares/roleMiddleware');

const { numericParams } = require('../utils/access');
const { storeImages } = require('../utils/images');
const { getRestaurantByManager } = require('../queries/restaurantQueries');
const { summarize } = require('../services/ai/restaurantAssistant');
const { getInsights } = require('../services/insights/restaurant');
const { handle } = require('../utils/handle');
const router = express.Router();

// The restaurant comes from the login: a manager cannot ask about another one
const ownRestaurant = async (req, res, next) => {
  req.days = Number(req.query.days ?? 30);
  if (![7, 30, 90].includes(req.days)) return res.status(400).json({ message: 'days must be one of 7, 30, 90' });
  req.restaurant = await getRestaurantByManager(req.user.userId);
  return req.restaurant ? next() : res.status(404).json({ message: 'You have no restaurant yet' });
};

// All routes require authentication
router.use(authMiddleware);

// Create a new restaurant (restaurant managers only)
router.post('/', restaurantManagerOnly(), storeImages('image', 'logo'), restaurantController.createRestaurant);

// Sales figures for the last 7, 30 or 90 days (restaurant managers only)
router.put('/pause', restaurantManagerOnly(), restaurantController.pause);
router.get('/sales', restaurantManagerOnly(), restaurantController.getSales);

// What sells, when it is busy, what guests say and what to expect. ?days=7|30|90
router.get('/insights', restaurantManagerOnly(), ownRestaurant, handle(async (req, res) => {
  res.json(await getInsights(req.restaurant.restaurant_id, req.days));
}));
// The same in words. Asked for apart, because it can take a few seconds.
router.get('/insights/summary', restaurantManagerOnly(), ownRestaurant, handle(async (req, res) => {
  res.json(await summarize(req.user.userId, req.restaurant.restaurant_id, await getInsights(req.restaurant.restaurant_id, req.days)));
}));

// Get a restaurant by ID (admin or restaurant manager)
router.get('/:id', numericParams('id'), adminOrRestaurantManager(), restaurantController.getRestaurant);

// Update restaurant details (admin or restaurant manager)
router.put('/:id', numericParams('id'), adminOrRestaurantManager(), storeImages('image', 'logo'), restaurantController.updateRestaurant);

// Delete a restaurant by ID (admin only)
router.delete('/:id', numericParams('id'), adminOnly(), restaurantController.deleteRestaurant);

// List all restaurants (admin sees all, managers see their own, customers see all)
router.get('/', checkRole(['admin', 'restaurant_manager', 'customer']), restaurantController.listRestaurants);

module.exports = router;
