const express = require('express');
const orderItemController = require('../controllers/orderItemController');
const { authMiddleware } = require('../middlewares/authMiddleware');
const { numericParams } = require('../utils/access');

const router = express.Router();

// Items are added when the order is created (POST /orders/:restaurantId) and
// can't be changed afterwards, because the customer pays for exactly those.

// Get all order items with food images for a specific order
router.get('/:orderId', authMiddleware, numericParams('orderId'), orderItemController.getOrderItemsWithImage);

module.exports = router;
