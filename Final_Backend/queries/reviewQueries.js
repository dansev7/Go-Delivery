const { query } = require('../config/db');

// Check if Menu Item exists
const checkMenuItemExists = async (menu_item_id) => {
  const result = await query('SELECT 1 FROM MenuItems WHERE menu_item_id = $1', [menu_item_id]);

  return result.rowCount > 0;
};

// Check if Rider exists
const checkRiderExists = async (rider_id) => {
  const result = await query('SELECT 1 FROM Users WHERE user_id = $1 AND role = $2', [rider_id, 'rider']);

  return result.rowCount > 0;
};

// Check if Restaurant exists
const checkRestaurantExists = async (restaurant_id) => {
  const result = await query('SELECT 1 FROM Restaurants WHERE restaurant_id = $1', [restaurant_id]);

  return result.rowCount > 0;
};

// Check if Customer exists
const checkCustomerExists = async (customer_id) => {
  const result = await query('SELECT 1 FROM Users WHERE user_id = $1 AND role = $2', [customer_id, 'customer']);
  return result.rowCount > 0;
};

// Create a new review
const createReview = async (menu_item_id, customer_id, rider_id, restaurant_id, rating, review_text) => {
  if (menu_item_id) {
    const { rows } = await query(
      `UPDATE RatingsAndReviews SET rating = $3, review_text = $4
       WHERE review_id = (SELECT review_id FROM RatingsAndReviews
                          WHERE customer_id = $1 AND menu_item_id = $2 ORDER BY review_id DESC LIMIT 1)
       RETURNING *`,
      [customer_id, menu_item_id, rating, review_text]
    );
    if (rows[0]) return rows[0];
  }
  // A dish says which restaurant it belongs to; the client is not asked
  const { rows } = await query(
    `INSERT INTO RatingsAndReviews (menu_item_id, customer_id, rider_id, restaurant_id, rating, review_text)
     VALUES ($1, $2, $3, COALESCE((SELECT restaurant_id FROM MenuItems WHERE menu_item_id = $1), $4), $5, $6)
     RETURNING *`,
    [menu_item_id, customer_id, rider_id, restaurant_id, rating, review_text]
  );
  return rows[0];
};

const hasReceivedItem = async (customer_id, menu_item_id) => {
  const { rowCount } = await query(
    `SELECT 1 FROM Orders o JOIN OrderItems oi USING (order_id)
     WHERE o.customer_id = $1 AND oi.menu_item_id = $2 AND o.order_status = 'delivered' LIMIT 1`,
    [customer_id, menu_item_id]
  );
  return rowCount > 0;
};

// Get reviews for a specific menu item, rider, or restaurant
const getReviews = async (menu_item_id, rider_id, restaurant_id) => {
  const result = await query(
    `SELECT rr.*, u.name AS customer_name, u.profile_picture AS customer_picture,
            mi.name AS food_name, mi.description AS food_description, mi.image AS food_image
     FROM RatingsAndReviews rr
     JOIN Users u ON u.user_id = rr.customer_id
     LEFT JOIN MenuItems mi ON mi.menu_item_id = rr.menu_item_id
     WHERE ($1::int IS NULL OR rr.menu_item_id = $1)
       AND ($2::int IS NULL OR rr.rider_id = $2)
       AND ($3::int IS NULL OR rr.restaurant_id = $3)
     ORDER BY rr.created_at DESC`,
    [menu_item_id || null, rider_id || null, restaurant_id || null]
  );
  return result.rows;
};

// Update a review. customer_id limits it to that customer's own reviews
const updateReview = async (review_id, rating, review_text, customer_id) => {
  const result = await query(
    `UPDATE RatingsAndReviews SET rating = $1, review_text = $2, updated_at = CURRENT_TIMESTAMP 
     WHERE review_id = $3 AND ($4::int IS NULL OR customer_id = $4) RETURNING *`,
    [rating, review_text, review_id, customer_id]
  );
  return result.rows[0];
};

// Delete a review. customer_id limits it to that customer's own reviews
const deleteReview = async (review_id, customer_id) => {
  const result = await query(
    'DELETE FROM RatingsAndReviews WHERE review_id = $1 AND ($2::int IS NULL OR customer_id = $2)',
    [review_id, customer_id]
  );
  return result.rowCount > 0;
};

// Aggregate ratings
const getAggregateRestaurantRating = async (restaurant_id) => {
  const result = await query(`
    SELECT AVG(rating) AS average_rating, COUNT(*) AS total_reviews
    FROM RatingsAndReviews
    WHERE restaurant_id = $1
  `, [restaurant_id]);
  return result.rows[0];
};

const getAggregateMenuItemRating = async (menu_item_id) => {
  const result = await query(`
    SELECT AVG(rating) AS average_rating, COUNT(*) AS total_reviews
    FROM RatingsAndReviews
    WHERE menu_item_id = $1
  `, [menu_item_id]);
  return result.rows[0];
};

const getAggregateRiderRating = async (rider_id) => {
  const result = await query(`
    SELECT AVG(rating) AS average_rating, COUNT(*) AS total_reviews
    FROM RatingsAndReviews
    WHERE rider_id = $1
  `, [rider_id]);
  return result.rows[0];
};

// Function to check if a review exists for a specific item by a customer
const checkReviewStatus = async (customer_id, menu_item_id) => {
  try {
    const result = await query(`
      SELECT 1 FROM RatingsAndReviews 
      WHERE customer_id = $1 AND menu_item_id = $2;
    `, [customer_id, menu_item_id]);
    
    return result.rowCount > 0;
  } catch (error) {
    console.error('Error checking review status:', error);
    throw new Error('Database query failed');
  }
};


module.exports = {
  hasReceivedItem,
  createReview,
  getReviews,
  updateReview,
  deleteReview,
  checkMenuItemExists,
  checkRiderExists,
  checkRestaurantExists,
  checkCustomerExists,
  getAggregateMenuItemRating,
  getAggregateRestaurantRating,
  getAggregateRiderRating,
  checkReviewStatus
};
