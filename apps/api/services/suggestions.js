// "For you": dishes scored by what this customer really ordered, liked and paid. Each one says why it is there.
const { query } = require('../config/db');
const { distanceKm } = require('../utils/position');
const { getOpenDishes } = require('./discover');

/** What the last half year says about a customer */
const getTaste = async (userId) => {
  const [{ rows: ordered }, { rows: liked }, { rows: rated }] = await Promise.all([
    query(
      `SELECT oi.menu_item_id, o.restaurant_id, COALESCE(m.category, r.category) AS category, oi.price, SUM(oi.quantity)::int AS times,
         (CURRENT_DATE - MAX(o.order_time)::date) AS days_ago
       FROM Orders o JOIN OrderItems oi USING (order_id) JOIN MenuItems m USING (menu_item_id) JOIN Restaurants r ON r.restaurant_id = o.restaurant_id
       WHERE o.customer_id = $1 AND o.placed AND o.order_status <> 'cancelled' AND o.order_time > CURRENT_DATE - 180
       GROUP BY 1, 2, 3, 4`,
      [userId]
    ),
    query('SELECT restaurant_id FROM Favorites WHERE user_id = $1', [userId]),
    query('SELECT menu_item_id, rating FROM RatingsAndReviews WHERE customer_id = $1 AND menu_item_id IS NOT NULL', [userId]),
  ]);
  const portions = ordered.reduce((sum, o) => sum + o.times, 0);
  const share = (key) => {
    const counts = new Map();
    for (const o of ordered) counts.set(o[key], (counts.get(o[key]) ?? 0) + o.times / portions);
    return counts;
  };
  return {
    portions, categories: share('category'), restaurants: share('restaurant_id'),
    dishes: new Map(ordered.map((o) => [o.menu_item_id, o])), liked: new Set(liked.map((l) => l.restaurant_id)),
    ratings: new Map(rated.map((r) => [r.menu_item_id, r.rating])),
    price: portions ? ordered.reduce((sum, o) => sum + Number(o.price) * o.times, 0) / portions : null,
  };
};

const weigh = (dish, taste, most) => {
  const reasons = [];
  const add = (points, reason) => { if (points > 0) reasons.push([points, reason]); };
  const category = dish.category ?? dish.restaurant_category;
  const before = taste.dishes.get(dish.menu_item_id);
  add((taste.categories.get(category) ?? 0) * 6, `You often order ${category?.toLowerCase()}`);
  add(taste.liked.has(dish.restaurant_id) ? 3 : 0, `From ${dish.restaurant_name}, one of your favourites`);
  add((taste.restaurants.get(dish.restaurant_id) ?? 0) * 2, `You like ${dish.restaurant_name}`);
  add(before ? Math.min(3, before.times * 0.6) : 0, before?.times > 1 ? `You had this ${before.times} times` : 'You had this before');
  add((taste.ratings.get(dish.menu_item_id) ?? 0) >= 4 ? 2 : 0, 'You rated this highly');
  add((Math.log2(1 + dish.sold) / Math.log2(2 + most)) * 1.2, 'Popular this month'); // a hint, not stronger than their own taste
  add(dish.rating_count >= 2 && Number(dish.rating) >= 4 ? (Number(dish.rating) - 3) * 1.5 : 0, `Rated ${Number(dish.rating).toFixed(1)} by others`);
  let score = reasons.reduce((sum, [points]) => sum + points, 0);
  if ((taste.ratings.get(dish.menu_item_id) ?? 5) <= 2) score -= 100; // never again
  if (before?.days_ago <= 1) score -= 3; // not the same as yesterday
  if (taste.price) score -= Math.min(2, Math.abs(Number(dish.price) / taste.price - 1)); // about what they usually pay
  reasons.sort((a, b) => b[0] - a[0]);
  return { score, reason: reasons[0]?.[1] ?? 'Something new to try' };
};

/** `personal` is false for people without orders: they see what others like */
const suggest = async (userId, { from = null, limit = 12 } = {}) => {
  const [taste, all] = await Promise.all([getTaste(userId), getOpenDishes()]);
  // What has to do with this customer, and what everybody likes. Weighing the whole city would change nothing.
  const dishes = all.filter((d, i) => i < 150 || taste.dishes.has(d.menu_item_id) || taste.restaurants.has(d.restaurant_id) || taste.liked.has(d.restaurant_id) || (taste.categories.get(d.category ?? d.restaurant_category) ?? 0) > 0.15);
  const most = all[0]?.sold ?? 0;
  const scored = dishes.map(({ at, ...d }) => ({ ...d, distance_km: distanceKm(from, at) })).map((d) => ({ dish: d, ...weigh(d, taste, most) })).filter((s) => s.score > -50).sort((a, b) => b.score - a.score);
  // Not ten dishes of one kitchen
  const perPlace = new Map();
  const chosen = [];
  for (const s of scored) {
    const n = perPlace.get(s.dish.restaurant_id) ?? 0;
    if (n >= 3) continue;
    perPlace.set(s.dish.restaurant_id, n + 1);
    chosen.push({ ...s.dish, reason: s.reason });
    if (chosen.length === limit) break;
  }
  return { personal: taste.portions > 0 || taste.liked.size > 0, dishes: chosen };
};

module.exports = { suggest, getTaste };
