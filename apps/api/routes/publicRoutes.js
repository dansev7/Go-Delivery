// For visitors without an account: they can look at everything there is to eat
const express = require('express');
const { rateLimit } = require('express-rate-limit');
const { ApplicationError, apply } = require('../services/applications');
const discover = require('../queries/discoverQueries');
const { popular, search } = require('../services/discover');
const { numericParams } = require('../utils/access');
const { handle } = require('../utils/handle');
const { positionOf } = require('../utils/position');

const router = express.Router();
// The same for everybody, and a minute old is fine
router.use((req, res, next) => { res.set('Cache-Control', 'public, max-age=60'); next(); });

router.get('/restaurants', handle(async (req, res) => res.json(await discover.listPlaces())));
router.get('/categories', handle(async (req, res) => res.json(await discover.listCategories())));
router.get('/restaurants/:id', numericParams('id'), handle(async (req, res) => {
  const place = await discover.getPlace(req.params.id);
  if (!place) return res.status(404).json({ message: 'This restaurant is not here any more' });
  const [menu, reviews] = await Promise.all([discover.getMenu(place.restaurant_id), discover.getPlaceReviews(place.restaurant_id)]);
  res.json({ ...place, menu, reviews });
}));
// What sells most right now, from kitchens that are open; not more than two dishes of one
router.get('/popular', handle(async (req, res) => res.json(await popular())));
// ?q=spicy chicken under 300 birr &lat= &lng=
router.get('/search', handle(async (req, res) => {
  const text = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  if (text.length > 300) return res.status(400).json({ message: 'Please use fewer words' });
  res.json(await search(text, { from: positionOf(req.query) }));
}));

// A restaurant or rider wants to join. Few people do that five times an hour.
const few = rateLimit({ windowMs: 60 * 60 * 1000, limit: 5, standardHeaders: 'draft-8', legacyHeaders: false, message: { message: 'We already have your application. Please call us if something is missing.' } });
router.post('/applications', few, handle(async (req, res) => {
  try {
    await apply(req.body);
    res.set('Cache-Control', 'no-store').status(201).json({ message: 'Thank you. We will call you.' });
  } catch (error) {
    if (!(error instanceof ApplicationError)) throw error;
    res.status(400).json({ message: error.message });
  }
}));

module.exports = router;
