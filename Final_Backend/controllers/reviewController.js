const ratingsAndReviewsQueries = require('../queries/reviewQueries');
const { isAdmin } = require('../utils/access');

// Customers can only touch their own reviews; null means no restriction
const ownerFilter = (user) => (isAdmin(user) ? null : user.userId);

// Validate existence of IDs
const validateForeignKeys = async (menu_item_id, rider_id, restaurant_id, customer_id) => {
   try {
    const results = await Promise.all([
      menu_item_id ? ratingsAndReviewsQueries.checkMenuItemExists(menu_item_id) : Promise.resolve(true),
      rider_id ? ratingsAndReviewsQueries.checkRiderExists(rider_id) : Promise.resolve(true),
      restaurant_id ? ratingsAndReviewsQueries.checkRestaurantExists(restaurant_id) : Promise.resolve(true),
      ratingsAndReviewsQueries.checkCustomerExists(customer_id)
    ]);

    return results.every(result => result === true);
  } catch (error) {
    console.error('Error validating foreign keys:', error); // Add this line to debug
    throw error;
  }
};

// Add a review
const addReview = async (req, res) => {
  try {
    const { menu_item_id, rider_id, restaurant_id, rating } = req.body;
    // The customer app calls the text review_text
    const feedback = req.body.review_text ?? req.body.feedback;
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return res.status(400).json({ message: 'Please choose a rating from 1 to 5' });
    }
    const customer_id = req.user.userId;

    // Only people who received a dish can rate it, once. Rating again replaces it.
    if (menu_item_id && !(await ratingsAndReviewsQueries.hasReceivedItem(customer_id, menu_item_id))) {
      return res.status(403).json({ message: 'You can rate a dish after it has been delivered to you' });
    }
    if (!menu_item_id && !rider_id && !restaurant_id) {
      return res.status(400).json({ message: 'Nothing to rate' });
    }

    // Validate foreign keys
    const isValid = await validateForeignKeys(menu_item_id, rider_id, restaurant_id, customer_id);
    if (!isValid) {
      return res.status(400).json({ message: 'Invalid references. Check your IDs.' });
    }

    const review = await ratingsAndReviewsQueries.createReview(
      menu_item_id, customer_id, rider_id, restaurant_id, rating, feedback
    );
    res.status(201).json(review);
  } catch (error) {
    console.error('addReview:', error.message);
    res.status(500).json({ message: 'Error adding review', error });
  }
};

// Get reviews for a specific menu item, rider, or restaurant
const getReviews = async (req, res) => {
  try {
    const { menu_item_id, rider_id, restaurant_id } = req.query;

    const reviews = await ratingsAndReviewsQueries.getReviews(menu_item_id, rider_id, restaurant_id);
    res.status(200).json(reviews);
  } catch (error) {
    console.error('getReviews:', error.message);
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
// Get aggregate rating for restaurant
const getRestaurantRating = async (req, res) => {
  try {
    const { restaurant_id } = req.params;
    const ratingData = await ratingsAndReviewsQueries.getAggregateRestaurantRating(restaurant_id);
    res.status(200).json(ratingData);
  } catch (error) {
    console.error('getRestaurantRating:', error.message);
    res.status(500).json({ message: 'Error fetching restaurant rating', error });
  }
};

// Get aggregate rating for menu item
const getMenuItemRating = async (req, res) => {
  try {
    const { menu_item_id } = req.params;
    const ratingData = await ratingsAndReviewsQueries.getAggregateMenuItemRating(menu_item_id);
    res.status(200).json(ratingData);
  } catch (error) {
    console.error('getMenuItemRating:', error.message);
    res.status(500).json({ message: 'Error fetching menu item rating', error });
  }
};

// Get aggregate rating for rider
const getRiderRating = async (req, res) => {
  try {
    const { rider_id } = req.params;
    const ratingData = await ratingsAndReviewsQueries.getAggregateRiderRating(rider_id);
    res.status(200).json(ratingData);
  } catch (error) {
    console.error('getRiderRating:', error.message);
    res.status(500).json({ message: 'Error fetching rider rating', error });
  }
};

// Function to check if a review exists for a specific item by a customer
const checkReviewStatus = async (req, res) => {
  try {
    const customer_id = req.user.userId; // Assuming customer_id is stored in req.user after authentication
    const { menu_item_id } = req.params;

    const reviewSubmitted = await ratingsAndReviewsQueries.checkReviewStatus(customer_id, menu_item_id);
    
    return res.status(200).json({ reviewSubmitted });
  } catch (error) {
    console.error('Error checking review status:', error);
    return res.status(500).json({ error: 'An error occurred while checking review status.' });
  }
};



module.exports = {
  addReview,
  getReviews,
  updateReview,
  deleteReview,
  getRestaurantRating,
  getMenuItemRating,
  getRiderRating,
  checkReviewStatus 
};
