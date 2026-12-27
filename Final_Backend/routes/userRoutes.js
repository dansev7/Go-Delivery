// routes/userRoutes.js
const express = require('express');
const userController = require('../controllers/userController');
const { authMiddleware, optionalAuth } = require('../middlewares/authMiddleware');
const { loginLimiter, passwordLimiter, registerLimiter, resetRequestLimiter } = require('../middlewares/rateLimit');
const { selfOrAdmin, numericParams } = require('../utils/access');

const router = express.Router();

// Register a new user
router.post('/register', optionalAuth, registerLimiter, userController.registerUser);

// Login a user
router.post('/login', loginLimiter, userController.loginUser);

// Get user profile (protected route)
router.get('/profile', authMiddleware, userController.getUserProfile);

// Update User profile
router.put('/update/:userId', authMiddleware, numericParams('userId'), userController.updateUser);

// Change password
router.post('/:userId/change-password', authMiddleware, numericParams('userId'), selfOrAdmin('userId'), passwordLimiter, userController.updateUserPassword);

// Request password reset
router.post('/password/reset-request', resetRequestLimiter, userController.requestPasswordReset);

// Reset password with token
router.post('/password/reset', passwordLimiter, userController.resetPassword);

module.exports = router;
