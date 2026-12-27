// routes/orderRoutes.js
const express = require('express');
const router = express.Router();
const orderController = require('../controllers/orderController');
const { authMiddleware } = require('../middlewares/authMiddleware');
const { adminOnly, customerOnly, riderOnly } = require('../middlewares/roleMiddleware');
const { selfOrAdmin, numericParams } = require('../utils/access');

// Create a new order
router.post('/:restaurantId', authMiddleware, customerOnly(), numericParams('restaurantId'), orderController.createOrder);

// Route to get rider's completed orders
router.get('/rider/completed-orders', authMiddleware,  orderController.getCompletedOrders);

// Get an order by ID
router.get('/:id', authMiddleware, numericParams('id'), orderController.getOrder);

// Get all orders for a restaurant
router.get('/restaurant/:restaurantId', authMiddleware, numericParams('restaurantId'), orderController.getOrdersForRestaurant);

// Get all orders by manager_id
router.get('/manager/:managerId', authMiddleware, numericParams('managerId'), selfOrAdmin('managerId'), orderController.getOrdersByManager);

// Route to get rider's active orders
router.get('/rider/active-orders', authMiddleware, orderController.getRiderActiveOrders);

// Route to update order status (e.g., mark as delivered)
router.put('/rider/update-order-status', authMiddleware, riderOnly(), orderController.updateOrderStatusRider);


// Update order status
router.put('/:id/status', authMiddleware, numericParams('id'), orderController.updateOrderStatus);

// Delete an order
router.delete('/:id', authMiddleware, numericParams('id'), orderController.deleteOrder);

// List orders for a customer
router.get('/customer/orders', authMiddleware, orderController.listOrdersForCustomer);

// List orders for a rider
router.get('/rider/orders', authMiddleware, orderController.listOrdersForRider);

// Update payment status
router.put('/:id/payment-status', authMiddleware, adminOnly(), numericParams('id'), orderController.updatePaymentStatus);

// Assign rider to an order
router.put('/:id/assign-rider', authMiddleware, riderOnly(), numericParams('id'), orderController.assignRider);

router.get('/', authMiddleware, adminOnly(), orderController.getAllOrders);


module.exports = router;
