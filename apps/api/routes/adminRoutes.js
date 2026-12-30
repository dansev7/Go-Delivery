const express = require('express');
const admin = require('../controllers/adminController');
const userController = require('../controllers/userController');
const { authMiddleware } = require('../middlewares/authMiddleware');
const { adminOnly } = require('../middlewares/roleMiddleware');
const { getInsights } = require('../services/insights/office');
const { summarizeOffice } = require('../services/ai/officeAssistant');
const { isReady, MODEL } = require('../services/ai/provider');
const { getUsage, FOR_ALL } = require('../services/ai/limits');
const { handle } = require('../utils/handle');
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
// Unusual days, slow steps, cancellations and who needs attention. ?days=7|30|90
const period = (req, res, next) => {
  req.days = Number(req.query.days ?? 30);
  return [7, 30, 90].includes(req.days) ? next() : res.status(400).json({ message: 'days must be one of 7, 30, 90' });
};
router.get('/insights', period, handle(async (req, res) => res.json(await getInsights(req.days))));
router.get('/insights/summary', period, handle(async (req, res) => res.json(await summarizeOffice(req.user.userId, await getInsights(req.days)))));
// How much AI is used, and whether it is switched on
router.get('/ai-usage', handle(async (req, res) => res.json({ on: isReady(), model: MODEL(), daily_tokens: FOR_ALL(), ...await getUsage() })));
router.get('/users', userController.getAllUsers);
router.delete('/users/:userId', userController.deleteUser);

module.exports = router;
