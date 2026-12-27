// routes/restaurantRoutes.js
const express = require('express');
const restaurantController = require('../controllers/restaurantController');
const {authMiddleware} = require('../middlewares/authMiddleware');
const { adminOnly, restaurantManagerOnly, adminOrRestaurantManager, checkRole } = require('../middlewares/roleMiddleware');

const { numericParams } = require('../utils/access');
const { storeImages } = require('../utils/images');
const router = express.Router();

// All routes require authentication
router.use(authMiddleware);

// Create a new restaurant (restaurant managers only)
router.post('/', restaurantManagerOnly(), storeImages('image', 'logo'), restaurantController.createRestaurant);

// Get restaurant Dashboard details (restaurant managers only)
router.get('/dashboard', restaurantManagerOnly(), restaurantController.getRestaurantDashboard);

// Sales figures for the last 7, 30 or 90 days (restaurant managers only)
router.get('/sales', restaurantManagerOnly(), restaurantController.getSales);

// Get a restaurant by ID (admin or restaurant manager)
router.get('/:id', numericParams('id'), adminOrRestaurantManager(), restaurantController.getRestaurant);

// Update restaurant details (admin or restaurant manager)
router.put('/:id', numericParams('id'), adminOrRestaurantManager(), storeImages('image', 'logo'), restaurantController.updateRestaurant);

// Delete a restaurant by ID (admin only)
router.delete('/:id', numericParams('id'), adminOnly(), restaurantController.deleteRestaurant);

// List all restaurants (admin sees all, managers see their own, customers see all)
router.get('/', checkRole(['admin', 'restaurant_manager', 'customer']), restaurantController.listRestaurants);

// Add a review (customers only)

module.exports = router;
