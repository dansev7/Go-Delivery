const express = require('express');
const orderItemController = require('../controllers/orderItemController');
const { authMiddleware } = require('../middlewares/authMiddleware');
const { selfOrAdmin, numericParams } = require('../utils/access');

const router = express.Router();

// Items are added when the order is created (POST /orders/:restaurantId) and
// can't be changed afterwards, because the customer pays for exactly those.

// The signed-in customer's own order items. Must stay above '/:orderId'.
router.get('/customers', authMiddleware, orderItemController.getAllOrderItemsForCustomer);

// Get all order items for a specific restaurant
router.get('/restaurant/:restaurantId', authMiddleware, numericParams('restaurantId'), orderItemController.getOrderItemsForRestaurant);

router.get('/customers/:customerId', authMiddleware, numericParams('customerId'), selfOrAdmin('customerId'), orderItemController.getOrderItemsForCustomer);

// Get all order items with food images for a specific order
router.get('/:orderId', authMiddleware, numericParams('orderId'), orderItemController.getOrderItemsWithImage);

module.exports = router;
