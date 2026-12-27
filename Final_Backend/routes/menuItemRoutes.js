const express = require('express');
const menuItemController = require('../controllers/menuItemController');
const { authMiddleware } = require('../middlewares/authMiddleware');
const { restaurantManagerOnly, checkRole } = require('../middlewares/roleMiddleware');

const { numericParams } = require('../utils/access');
const { storeImages } = require('../utils/images');
const router = express.Router();

// All routes require authentication
router.use(authMiddleware);

// Create a new menu item (restaurant managers only)
router.post('/:restaurantId', numericParams('restaurantId'), restaurantManagerOnly(), storeImages('image'), menuItemController.createMenuItem);

// Get a menu item by ID (all authenticated users)
router.get('/:id', numericParams('id'), checkRole(['admin', 'restaurant_manager', 'customer']), menuItemController.getMenuItem);

// Update menu item details (restaurant managers only)
router.put('/:id', numericParams('id'), restaurantManagerOnly(), storeImages('image'), menuItemController.updateMenuItem);

// Delete a menu item by ID (restaurant managers only)
router.delete('/:id', numericParams('id'), restaurantManagerOnly(), menuItemController.deleteMenuItem);

// List menu items by restaurant ID (restaurant managers)
router.get('/restaurants/:restaurantId', numericParams('restaurantId'), restaurantManagerOnly(), menuItemController.listMenuItemsByRestaurant);

// List Menu item for customer
router.get('/restaurant/:restaurantId', numericParams('restaurantId'), checkRole(['customer']), menuItemController.listMenuItemsByRestaurantCustomer);


module.exports = router;
