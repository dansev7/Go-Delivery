const { query } = require('../config/db');

// Rate a dish. Rating it again replaces the earlier review.
const createReview = async (menu_item_id, customer_id, rating, review_text) => {
  const changed = await query(
    `UPDATE RatingsAndReviews SET rating = $3, review_text = $4
     WHERE review_id = (SELECT review_id FROM RatingsAndReviews
                        WHERE customer_id = $1 AND menu_item_id = $2 ORDER BY review_id DESC LIMIT 1)
     RETURNING *`,
    [customer_id, menu_item_id, rating, review_text]
  );
  if (changed.rows[0]) return changed.rows[0];
  const { rows } = await query(
    `INSERT INTO RatingsAndReviews (menu_item_id, customer_id, restaurant_id, rating, review_text)
     SELECT menu_item_id, $2, restaurant_id, $3, $4 FROM MenuItems WHERE menu_item_id = $1 RETURNING *`,
    [menu_item_id, customer_id, rating, review_text]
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

// Latest reviews of a restaurant, or of all with null. `rating` leaves only the high (4 and 5) or low ones; `before` continues a list.
const REVIEW_PAGE = 30;
const getReviews = async (restaurantId, { rating = null, before = null } = {}) => {
  const { rows } = await query(
    `SELECT rr.*, u.name AS customer_name, u.profile_picture AS customer_picture, mi.name AS food_name, r.name AS restaurant_name
     FROM RatingsAndReviews rr
     JOIN Users u ON u.user_id = rr.customer_id
     LEFT JOIN MenuItems mi ON mi.menu_item_id = rr.menu_item_id
     LEFT JOIN Restaurants r ON r.restaurant_id = rr.restaurant_id
     WHERE ($1::int IS NULL OR rr.restaurant_id = $1) AND ($2::int IS NULL OR rr.review_id < $2)
       AND ($3::text IS NULL OR (rr.rating >= 4) = ($3 = 'high'))
     ORDER BY rr.review_id DESC LIMIT ${REVIEW_PAGE}`,
    [restaurantId, before, rating]
  );
  return rows;
};

// How many reviews gave how many stars, in total and for the dishes rated most
const getReviewSummary = async (restaurantId) => {
  const [stars, dishes] = await Promise.all([
    query('SELECT rating, COUNT(*)::int AS count FROM RatingsAndReviews WHERE restaurant_id = $1 GROUP BY rating', [restaurantId]),
    query(
      `SELECT mi.name, COUNT(*)::int AS count, ROUND(AVG(rr.rating), 1) AS average
       FROM RatingsAndReviews rr JOIN MenuItems mi USING (menu_item_id)
       WHERE rr.restaurant_id = $1 GROUP BY mi.menu_item_id, mi.name ORDER BY count DESC, mi.name LIMIT 20`,
      [restaurantId]
    ),
  ]);
  return { stars: stars.rows, dishes: dishes.rows };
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

module.exports = {
  hasReceivedItem,
  createReview,
  getReviews,
  getReviewSummary,
  updateReview,
  deleteReview,
};
