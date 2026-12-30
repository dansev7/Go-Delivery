// Questions in plain words. Who asks decides what may be looked at; the question never does.
const express = require('express');
const { rateLimit } = require('express-rate-limit');
const { askFood } = require('../services/ai/foodAssistant');
const { readConversation } = require('../services/ai/shapes');
const { authMiddleware } = require('../middlewares/authMiddleware');
const { customerOnly } = require('../middlewares/roleMiddleware');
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

module.exports = router;
