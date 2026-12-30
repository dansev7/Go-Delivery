// Questions in plain words. Who asks decides what may be looked at; the question never does.
const express = require('express');
const { rateLimit } = require('express-rate-limit');
const { askFood } = require('../services/ai/foodAssistant');
const { askOffice } = require('../services/ai/officeAssistant');
const { askRestaurant } = require('../services/ai/restaurantAssistant');
const { readConversation } = require('../services/ai/shapes');
const { getRestaurantByManager } = require('../queries/restaurantQueries');
const { authMiddleware } = require('../middlewares/authMiddleware');
const { adminOnly, customerOnly, restaurantManagerOnly } = require('../middlewares/roleMiddleware');
const { handle } = require('../utils/handle');
const { positionOf } = require('../utils/position');

const router = express.Router();
router.use(authMiddleware);
// Answers take work, with or without AI
router.use(rateLimit({ windowMs: 60 * 1000, limit: 12, keyGenerator: (req) => String(req.user.userId), standardHeaders: 'draft-8', legacyHeaders: false, message: { message: 'One moment, please. You can ask again in a minute.' } }));
router.use((req, res, next) => {
  req.messages = readConversation(req.body.messages);
  if (!req.messages) return res.status(400).json({ message: 'Ask a question first' });
  next();
});

router.post('/food', customerOnly(), handle(async (req, res) => res.json(await askFood(req.user.userId, req.messages, positionOf(req.query)))));
router.post('/restaurant', restaurantManagerOnly(), handle(async (req, res) => {
  const restaurant = await getRestaurantByManager(req.user.userId);
  if (!restaurant) return res.status(404).json({ message: 'You have no restaurant yet' });
  res.json(await askRestaurant(req.user.userId, restaurant.restaurant_id, req.messages));
}));
router.post('/office', adminOnly(), handle(async (req, res) => res.json(await askOffice(req.user.userId, req.messages))));

module.exports = router;
