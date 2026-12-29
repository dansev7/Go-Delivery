// routes/orderRoutes.js
const express = require('express');
const router = express.Router();
const orderController = require('../controllers/orderController');
const { authMiddleware } = require('../middlewares/authMiddleware');
const { adminOnly, customerOnly } = require('../middlewares/roleMiddleware');
const { numericParams } = require('../utils/access');

// Create a new order
router.post('/:restaurantId', authMiddleware, customerOnly(), numericParams('restaurantId'), orderController.createOrder);

// What an order would cost, with fees and discount. Nothing is saved.
router.post('/:restaurantId/quote', authMiddleware, customerOnly(), numericParams('restaurantId'), orderController.quote);

// The customer cancels before the restaurant accepts
router.put('/:id/cancel', authMiddleware, customerOnly(), numericParams('id'), orderController.cancelOrder);

// Get an order by ID
router.get('/:id', authMiddleware, numericParams('id'), orderController.getOrder);

// Get all orders for a restaurant
router.get('/restaurant/:restaurantId', authMiddleware, numericParams('restaurantId'), orderController.getOrdersForRestaurant);

// Update order status
router.put('/:id/status', authMiddleware, numericParams('id'), orderController.updateOrderStatus);

// Delete an order
router.delete('/:id', authMiddleware, numericParams('id'), orderController.deleteOrder);

// List orders for a customer
router.get('/customer/orders', authMiddleware, orderController.listOrdersForCustomer);

// Update payment status
router.put('/:id/payment-status', authMiddleware, adminOnly(), numericParams('id'), orderController.updatePaymentStatus);

module.exports = router;
