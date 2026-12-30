const express = require('express');
const customer = require('../controllers/customerController');
const { authMiddleware } = require('../middlewares/authMiddleware');
const { customerOnly } = require('../middlewares/roleMiddleware');
const complaints = require('../controllers/complaintController');
const { getCustomerInsights } = require('../queries/insightQueries');
const { suggest } = require('../services/suggestions');
const { numericParams } = require('../utils/access');
const { handle } = require('../utils/handle');
const { positionOf } = require('../utils/position');

const router = express.Router();
router.use(authMiddleware, customerOnly());

router.get('/addresses', customer.listAddresses);
router.post('/addresses', customer.saveAddress);
router.put('/addresses/:id', numericParams('id'), customer.saveAddress);
router.delete('/addresses/:id', numericParams('id'), customer.deleteAddress);

router.get('/favorites', customer.listFavorites);
router.put('/favorites/:id', numericParams('id'), customer.addFavorite);
router.delete('/favorites/:id', numericParams('id'), customer.removeFavorite);

// Something went wrong with an order
router.get('/complaints', complaints.listOwn);
router.post('/complaints', complaints.create);

// Dishes this customer will probably like, and why
router.get('/suggestions', handle(async (req, res) => res.json(await suggest(req.user.userId, { from: positionOf(req.query) }))));
// Their own habits: spending, favourite kitchens, usual time
router.get('/insights', handle(async (req, res) => res.json(await getCustomerInsights(req.user.userId))));

module.exports = router;
