// For visitors without an account: they can look at everything there is to eat
const express = require('express');
const discover = require('../queries/discoverQueries');
const { search } = require('../services/discover');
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
// ?q=spicy chicken under 300 birr &lat= &lng=
router.get('/search', handle(async (req, res) => {
  const text = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  if (text.length > 300) return res.status(400).json({ message: 'Please use fewer words' });
  res.json(await search(text, { from: positionOf(req.query) }));
}));

module.exports = router;
