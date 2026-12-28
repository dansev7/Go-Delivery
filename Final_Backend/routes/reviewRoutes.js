const express = require('express');
const ratingsAndReviewsController = require('../controllers/reviewController');
const { authMiddleware } = require('../middlewares/authMiddleware');

const { numericParams } = require('../utils/access');
const router = express.Router();

// Add a review
router.post('/', authMiddleware, ratingsAndReviewsController.addReview);

// Update a review
router.put('/:reviewId', authMiddleware, numericParams('reviewId'), ratingsAndReviewsController.updateReview);

// Delete a review
router.delete('/:reviewId', authMiddleware, numericParams('reviewId'), ratingsAndReviewsController.deleteReview);

// How a restaurant is rated, in numbers
router.get('/summary/:restaurantId', authMiddleware, numericParams('restaurantId'), ratingsAndReviewsController.getReviewSummary);

// The latest reviews of a restaurant
router.get('/', authMiddleware, ratingsAndReviewsController.getReviews);

module.exports = router;
