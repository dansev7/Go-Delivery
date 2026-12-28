// routes/userRoutes.js
const express = require('express');
const userController = require('../controllers/userController');
const { authMiddleware, optionalAuth } = require('../middlewares/authMiddleware');
const { loginLimiter, passwordLimiter, registerLimiter, resetRequestLimiter } = require('../middlewares/rateLimit');
const { selfOrAdmin, numericParams } = require('../utils/access');

const { isPushToken, saveToken, removeToken } = require('../services/push');
const { storeImages } = require('../utils/images');
const router = express.Router();

// People without an account can't upload files; they can add a picture later
const staffImagesOnly = (req, res, next) => {
  if (!req.user) delete req.body.profile_picture;
  next();
};

// Register a new user
router.post('/register', optionalAuth, registerLimiter, staffImagesOnly, storeImages('profile_picture'), userController.registerUser);

// Login a user
router.post('/login', loginLimiter, userController.loginUser);

// Get user profile (protected route)
router.get('/profile', authMiddleware, userController.getUserProfile);

// Update User profile
router.put('/update/:userId', authMiddleware, numericParams('userId'), storeImages('profile_picture'), userController.updateUser);

// Notifications on this phone, for whoever is signed in
const pushToken = (change) => async (req, res, next) => {
  if (!isPushToken(req.body?.token)) return res.status(400).json({ message: 'Invalid notification token' });
  try {
    await change(req.user.userId, req.body.token);
    res.status(204).end();
  } catch (error) {
    next(error);
  }
};
router.put('/push-token', authMiddleware, pushToken(saveToken));
router.delete('/push-token', authMiddleware, pushToken(removeToken));

// Change password
router.post('/:userId/change-password', authMiddleware, numericParams('userId'), selfOrAdmin('userId'), passwordLimiter, userController.updateUserPassword);

// Request password reset
router.post('/password/reset-request', resetRequestLimiter, userController.requestPasswordReset);

// Reset password with token
router.post('/password/reset', passwordLimiter, userController.resetPassword);

module.exports = router;
