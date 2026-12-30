// What anybody may see: open menus, without private details of the restaurant
const { query } = require('../config/db');

const PLACE = `r.restaurant_id, r.name, r.location, r.phone_number, r.image, r.logo, r.opening_hours, r.average_delivery_time, r.category,
  r.rating, r.rating_count, r.latitude, r.longitude, COALESCE(r.paused_until > LOCALTIMESTAMP, FALSE) AS paused`;
const DISH = `m.menu_item_id, m.restaurant_id, m.name, m.price, m.description, m.image, m.category, m.rating, m.rating_count, m.options`;
const ON_MENU = 'm.deleted_at IS NULL AND m.availability_status IS NOT FALSE AND r.deleted_at IS NULL';

const listPlaces = async () => (await query(`SELECT ${PLACE} FROM Restaurants r WHERE r.deleted_at IS NULL ORDER BY r.rating_count DESC, r.restaurant_id`)).rows;
const getPlace = async (id) => (await query(`SELECT ${PLACE} FROM Restaurants r WHERE r.restaurant_id = $1 AND r.deleted_at IS NULL`, [id])).rows[0];
const getMenu = async (id) => (await query(`SELECT ${DISH} FROM MenuItems m JOIN Restaurants r USING (restaurant_id) WHERE m.restaurant_id = $1 AND ${ON_MENU} ORDER BY m.menu_item_id`, [id])).rows;
const getPlaceReviews = async (id) => (await query(
  `SELECT rr.review_id, rr.rating, rr.review_text, rr.created_at, SPLIT_PART(u.name, ' ', 1) AS customer_name, m.name AS food_name
   FROM RatingsAndReviews rr JOIN Users u ON u.user_id = rr.customer_id LEFT JOIN MenuItems m ON m.menu_item_id = rr.menu_item_id
   WHERE rr.restaurant_id = $1 AND LENGTH(TRIM(COALESCE(rr.review_text, ''))) > 0 ORDER BY rr.review_id DESC LIMIT 12`,
  [id]
)).rows;
const listCategories = async () => (await query('SELECT category_id, name, image FROM Categories ORDER BY category_id')).rows;

const TEXT = `LOWER(CONCAT_WS(' ', m.name, m.description, m.category, r.category, r.name))`;
const like = (word) => `%${word.replace(/[\\%_]/g, '\\$&')}%`;

/**
 * Dishes that fit. `groups` is a list of lists: at least one word of every list must appear.
 * `without` are words that must not appear in the name or description.
 */
const searchDishes = async ({ groups = [], without = [], minPrice = null, maxPrice = null, restaurantId = null, limit = 400 }) => (await query(
  `SELECT ${DISH}, r.name AS restaurant_name, r.category AS restaurant_category, r.opening_hours, r.average_delivery_time, r.rating AS restaurant_rating,
     r.latitude, r.longitude, COALESCE(r.paused_until > LOCALTIMESTAMP, FALSE) AS paused
   FROM MenuItems m JOIN Restaurants r USING (restaurant_id)
   WHERE ${ON_MENU} AND ($1::numeric IS NULL OR m.price >= $1) AND ($2::numeric IS NULL OR m.price <= $2) AND ($3::int IS NULL OR m.restaurant_id = $3)
     AND NOT LOWER(CONCAT_WS(' ', m.name, m.description)) LIKE ANY($4)
     ${groups.map((_, i) => `AND ${TEXT} LIKE ANY($${i + 6})`).join(' ')}
   ORDER BY m.rating_count DESC, m.menu_item_id LIMIT $5`,
  [minPrice, maxPrice, restaurantId, without.map(like), limit, ...groups.map((words) => words.map(like))]
)).rows;

const getDishes = async (ids) => (await query(
  `SELECT ${DISH}, r.name AS restaurant_name, r.category AS restaurant_category, r.opening_hours, r.average_delivery_time, r.rating AS restaurant_rating,
     r.latitude, r.longitude, COALESCE(r.paused_until > LOCALTIMESTAMP, FALSE) AS paused
   FROM MenuItems m JOIN Restaurants r USING (restaurant_id) WHERE ${ON_MENU} AND m.menu_item_id = ANY($1)`, [ids])).rows;

/** Every word that is on some menu, for repairing typing mistakes */
const getVocabulary = async () => (await query(
  `SELECT DISTINCT word FROM MenuItems m JOIN Restaurants r USING (restaurant_id), REGEXP_SPLIT_TO_TABLE(LOWER(CONCAT_WS(' ', m.name, m.category, r.category, r.name)), '[^[:alnum:]]+') AS word
   WHERE ${ON_MENU} AND LENGTH(word) > 3`)).rows.map((r) => r.word);

module.exports = { listPlaces, getPlace, getMenu, getPlaceReviews, listCategories, searchDishes, getDishes, getVocabulary };
