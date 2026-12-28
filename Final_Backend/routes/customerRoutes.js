const express = require('express');
const customer = require('../controllers/customerController');
const { authMiddleware } = require('../middlewares/authMiddleware');
const { customerOnly } = require('../middlewares/roleMiddleware');
const { numericParams } = require('../utils/access');

const router = express.Router();
router.use(authMiddleware, customerOnly());

router.get('/addresses', customer.listAddresses);
router.post('/addresses', customer.saveAddress);
router.put('/addresses/:id', numericParams('id'), customer.saveAddress);
router.delete('/addresses/:id', numericParams('id'), customer.deleteAddress);

router.get('/favorites', customer.listFavorites);
router.put('/favorites/:id', numericParams('id'), customer.addFavorite);
router.delete('/favorites/:id', numericParams('id'), customer.removeFavorite);

module.exports = router;
