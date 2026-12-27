// routes/deliveryRoutes.js
const express = require('express');
const router = express.Router();
const { authMiddleware } = require('../middlewares/authMiddleware');
const { riderOnly } = require('../middlewares/roleMiddleware');
const { fetchAvailableDeliveries } = require('../controllers/deliveryController');

// Define the GET route to fetch available deliveries
router.get('/', authMiddleware, riderOnly(), fetchAvailableDeliveries);

module.exports = router;
