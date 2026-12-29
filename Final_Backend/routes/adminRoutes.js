const express = require('express');
const admin = require('../controllers/adminController');
const userController = require('../controllers/userController');
const { authMiddleware } = require('../middlewares/authMiddleware');
const { adminOnly } = require('../middlewares/roleMiddleware');
const { numericParams } = require('../utils/access');

const router = express.Router();

// All admin routes require authentication and admin role
router.use(authMiddleware);
router.use(adminOnly());

// Figures for the last 1, 7, 30 or 90 days
router.get('/overview', admin.overview);
// ?state=problem|active|delivered|cancelled|unpaid &search= &before=<order id>
router.get('/orders', admin.orders);
router.post('/orders/:id/refund', numericParams('id'), admin.refund);
// Who gets what from the orders of a period, and the cash riders still hold
router.get('/money', admin.money);
router.post('/riders/:id/cash-received', numericParams('id'), admin.cashReceived);
router.post('/payments/:reference/refund', admin.refundPayment);
router.get('/reviews', admin.reviews);
router.get('/promos', admin.promos);
router.post('/promos', admin.addPromo);
router.put('/promos/:code', admin.changePromo);
router.get('/settings', admin.settings);
router.put('/settings', admin.changeSettings);
router.get('/users', userController.getAllUsers);
router.delete('/users/:userId', userController.deleteUser);

module.exports = router;
