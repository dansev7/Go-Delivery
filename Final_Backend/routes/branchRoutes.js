// routes/branchRoutes.js
const express = require('express');
const router = express.Router();
const { authMiddleware } = require('../middlewares/authMiddleware');
const { getBranches } = require('../controllers/branchesController');

// Define the route to fetch branches
router.get('/', authMiddleware, getBranches);

module.exports = router;
