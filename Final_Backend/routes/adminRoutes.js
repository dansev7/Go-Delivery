const express = require('express');
const { overview, orders } = require('../controllers/adminController');
const userController = require('../controllers/userController');
const { authMiddleware } = require('../middlewares/authMiddleware');
const { adminOnly } = require('../middlewares/roleMiddleware');

const router = express.Router();

// All admin routes require authentication and admin role
router.use(authMiddleware);
router.use(adminOnly());

// Figures for the last 1, 7, 30 or 90 days
router.get('/overview', overview);
// ?state=problem|active|delivered|cancelled|unpaid &search= &before=<order id>
router.get('/orders', orders);
router.get('/users', userController.getAllUsers);
router.delete('/users/:userId', userController.deleteUser);

module.exports = router;
