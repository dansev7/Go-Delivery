const ratingsAndReviewsQueries = require('../queries/reviewQueries');
const { isAdmin } = require('../utils/access');

// Customers can only touch their own reviews; null means no restriction
const ownerFilter = (user) => (isAdmin(user) ? null : user.userId);

// Add a review
const addReview = async (req, res) => {
  try {
    const { menu_item_id, rating } = req.body;
    // The customer app calls the text review_text
    const feedback = req.body.review_text ?? req.body.feedback;
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return res.status(400).json({ message: 'Please choose a rating from 1 to 5' });
    }
    const customer_id = req.user.userId;

    // Only people who received a dish can rate it, once. Rating again replaces it.
    if (!Number.isInteger(menu_item_id)) {
      return res.status(400).json({ message: 'Choose the dish to rate' });
    }
    if (!(await ratingsAndReviewsQueries.hasReceivedItem(customer_id, menu_item_id))) {
      return res.status(403).json({ message: 'You can rate a dish after it has been delivered to you' });
    }
    const text = typeof feedback === 'string' ? feedback.trim().slice(0, 1000) : null;
    const review = await ratingsAndReviewsQueries.createReview(menu_item_id, customer_id, rating, text);
    res.status(201).json(review);
  } catch (error) {
    console.error('addReview:', error.message);
    res.status(500).json({ message: 'Error adding review', error });
  }
};

// ?restaurant_id= &rating=high|low &before=<review id>
const getReviews = async (req, res) => {
  try {
    const { restaurant_id, rating } = req.query;
    if (!/^\d{1,9}$/.test(restaurant_id)) return res.status(400).json({ message: 'Say which restaurant' });
    res.json(await ratingsAndReviewsQueries.getReviews(Number(restaurant_id), {
      rating: ['high', 'low'].includes(rating) ? rating : null, before: Number.parseInt(req.query.before, 10) || null,
    }));
  } catch (error) {
    console.error('getReviews:', error.message);
    res.status(500).json({ message: 'Error fetching reviews', error });
  }
};

const getReviewSummary = async (req, res) => {
  try {
    res.json(await ratingsAndReviewsQueries.getReviewSummary(req.params.restaurantId));
  } catch (error) {
    console.error('getReviewSummary:', error.message);
    res.status(500).json({ message: 'Error fetching reviews', error });
  }
};

// Update a review
const updateReview = async (req, res) => {
  try {
    const review_id = req.params.reviewId;
    const { rating, review_text } = req.body;

    const updatedReview = await ratingsAndReviewsQueries.updateReview(review_id, rating, review_text, ownerFilter(req.user));
    if (!updatedReview) return res.status(404).json({ message: 'Review not found' });
    res.status(200).json(updatedReview);
  } catch (error) {
    console.error('updateReview:', error.message);
    res.status(500).json({ message: 'Error updating review', error });
  }
};

// Delete a review
const deleteReview = async (req, res) => {
  try {
    const review_id = req.params.reviewId;

    const deleted = await ratingsAndReviewsQueries.deleteReview(review_id, ownerFilter(req.user));
    if (!deleted) return res.status(404).json({ message: 'Review not found' });
    res.status(204).json({ message: 'Review deleted' });
  } catch (error) {
    console.error('deleteReview:', error.message);
    res.status(500).json({ message: 'Error deleting review', error });
  }
};

module.exports = {
  addReview,
  getReviews,
  getReviewSummary,
  updateReview,
  deleteReview,
};
