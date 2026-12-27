const express = require('express');
const { selfOrAdmin, numericParams } = require('../utils/access');
const router = express.Router();
const earningsController = require('../controllers/earningController');
const { authMiddleware } = require('../middlewares/authMiddleware');

// Route to get earnings (today, week, month)
// router.get('/earnings/:period', authMiddleware, earningsController.getRiderEarnings);

// Route to fetch earnings for a specific rider
router.get('/:riderId', authMiddleware, numericParams('riderId'), selfOrAdmin('riderId'), earningsController.getRiderEarnings);

module.exports = router;
