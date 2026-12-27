const express = require('express');
const riderController = require('../controllers/riderController');
const { authMiddleware } = require('../middlewares/authMiddleware');
const roleMiddleware = require('../middlewares/roleMiddleware');

const { selfOrAdmin, numericParams } = require('../utils/access');
const router = express.Router();

// Staff can look up any rider, a rider only their own record
const ridersOnlySelf = (req, res, next) =>
  req.user.role === 'restaurant_manager' ? next() : selfOrAdmin('riderId')(req, res, next);

// Professional SaaS API Routes with proper validation and authorization

// Public routes (for admin/restaurant managers)
router.get('/available', authMiddleware, roleMiddleware.adminOrRestaurantManager(), riderController.getAvailableRiders);

// Paths used by the admin panel and the rider app. The GETs must stay above
// '/:riderId', which would otherwise capture them as a rider ID.
router.get('/all-riders', authMiddleware, roleMiddleware.adminOnly(), riderController.getAllRiders);
router.get('/available-orders', authMiddleware, roleMiddleware.riderOnly(), riderController.getAvailableOrders);
router.get('/accepted-orders', authMiddleware, roleMiddleware.riderOnly(), riderController.getAcceptedOrders);
router.get('/delivered-orders', authMiddleware, roleMiddleware.riderOnly(), riderController.getDeliveredOrders);
router.put('/accept-order/:order_id', authMiddleware, numericParams('order_id'), roleMiddleware.riderOnly(), riderController.acceptOrder);
router.put('/mark-delivered/:order_id', authMiddleware, numericParams('order_id'), roleMiddleware.riderOnly(), riderController.completeOrder);

router.get('/:riderId', authMiddleware, ridersOnlySelf, riderController.getRiderById);

// Rider registration (authenticated users only)
router.post('/register', 
  authMiddleware, 
  riderController.validateRiderData, 
  riderController.registerRider
);

// Rider management (admin only)
router.put('/:riderId', authMiddleware, roleMiddleware.adminOnly(), numericParams('riderId'), riderController.validateRiderData, riderController.updateRider);
router.delete('/:riderId', authMiddleware, roleMiddleware.adminOnly(), riderController.deleteRider);

// Rider-specific routes (authenticated rider only)
router.get('/profile/me', authMiddleware, roleMiddleware.riderOnly(), riderController.getRiderProfile);
router.put('/profile/me', authMiddleware, roleMiddleware.riderOnly(), riderController.updateRiderProfile);
router.get('/location/me', authMiddleware, roleMiddleware.riderOnly(), riderController.getRiderLocation);
router.put('/location/me', authMiddleware, roleMiddleware.riderOnly(), riderController.updateRiderLocation);
router.put('/status/:riderId', authMiddleware, numericParams('riderId'), selfOrAdmin('riderId'), riderController.updateRiderStatus);

// Order management routes (rider only)
router.get('/orders/available', authMiddleware, roleMiddleware.riderOnly(), riderController.getAvailableOrders);
router.get('/orders/accepted', authMiddleware, roleMiddleware.riderOnly(), riderController.getAcceptedOrders);
router.get('/orders/assigned', authMiddleware, roleMiddleware.riderOnly(), riderController.getAssignedOrders);
router.get('/orders/delivered', authMiddleware, roleMiddleware.riderOnly(), riderController.getDeliveredOrders);
router.post('/orders/:order_id/assign', authMiddleware, numericParams('order_id'), roleMiddleware.riderOnly(), riderController.acceptOrder);
router.put('/orders/:order_id/accept', authMiddleware, numericParams('order_id'), roleMiddleware.riderOnly(), riderController.acceptOrder);
router.put('/orders/:order_id/complete', authMiddleware, numericParams('order_id'), roleMiddleware.riderOnly(), riderController.completeOrder);

module.exports = router;
