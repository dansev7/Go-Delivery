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

// Paths used by the admin panel and the rider app. The GETs must stay above
// '/:riderId', which would otherwise capture them as a rider ID.
router.get('/all-riders', authMiddleware, roleMiddleware.adminOnly(), riderController.getAllRiders);
router.get('/available-orders', authMiddleware, roleMiddleware.riderOnly(), riderController.getAvailableOrders);
router.get('/accepted-orders', authMiddleware, roleMiddleware.riderOnly(), riderController.getAcceptedOrders);
router.get('/delivered-orders', authMiddleware, roleMiddleware.riderOnly(), riderController.getDeliveredOrders);
router.put('/accept-order/:order_id', authMiddleware, numericParams('order_id'), roleMiddleware.riderOnly(), riderController.acceptOrder);
router.put('/release/:order_id', authMiddleware, numericParams('order_id'), roleMiddleware.riderOnly(), riderController.releaseOrder);
router.put('/picked-up/:order_id', authMiddleware, numericParams('order_id'), roleMiddleware.riderOnly(), riderController.pickUpOrder);
router.put('/position', authMiddleware, roleMiddleware.riderOnly(), riderController.updatePosition);
router.put('/mark-delivered/:order_id', authMiddleware, numericParams('order_id'), roleMiddleware.riderOnly(), riderController.completeOrder);

router.get('/:riderId', authMiddleware, ridersOnlySelf, riderController.getRiderById);

// Rider management (admin only)
router.put('/:riderId', authMiddleware, roleMiddleware.adminOnly(), numericParams('riderId'), riderController.validateRiderData, riderController.updateRider);
router.delete('/:riderId', authMiddleware, roleMiddleware.adminOnly(), riderController.deleteRider);

router.put('/status/:riderId', authMiddleware, numericParams('riderId'), selfOrAdmin('riderId'), riderController.updateRiderStatus);

module.exports = router;
