const express = require('express');
const admin = require('../controllers/adminController');
const userController = require('../controllers/userController');
const { authMiddleware } = require('../middlewares/authMiddleware');
const { adminOnly } = require('../middlewares/roleMiddleware');
const complaints = require('../controllers/complaintController');
const { countOpen } = require('../queries/complaintQueries');
const applications = require('../services/applications');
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
router.get('/complaints', complaints.list);
router.post('/complaints/:id/solve', numericParams('id'), complaints.solve);
// Restaurants and riders who want to join. ?status=new|approved|declined
const decide = (work) => handle(async (req, res) => {
  try {
    res.json(await work(req.params.id, applications.words(req.body.note, 500), req.user.userId) ?? { done: true });
  } catch (error) {
    if (!(error instanceof applications.ApplicationError)) throw error;
    res.status(409).json({ message: error.message });
  }
});
router.get('/applications', handle(async (req, res) => {
  const status = ['new', 'approved', 'declined'].includes(req.query.status) ? req.query.status : 'new';
  res.json(await applications.list(status, Number.parseInt(req.query.before, 10) || null));
}));
router.post('/applications/:id/approve', numericParams('id'), decide(applications.approve));
router.post('/applications/:id/decline', numericParams('id'), decide(applications.decline));
// What waits for somebody at the office
router.get('/waiting', handle(async (req, res) => res.json({ complaints: await countOpen(), applications: await applications.countNew() })));
// How much AI is used, and whether it is switched on
router.get('/ai-usage', handle(async (req, res) => res.json({ on: isReady(), model: MODEL(), daily_tokens: FOR_ALL(), ...await getUsage() })));
router.get('/users', userController.getAllUsers);
router.delete('/users/:userId', userController.deleteUser);

module.exports = router;
