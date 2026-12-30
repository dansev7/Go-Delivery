// Finds dishes for a wish, best first. Used by the search page and by the food assistant.
const discover = require('../queries/discoverQueries');
const { isOpen } = require('../utils/hours');
const { distanceKm } = require('../utils/position');
const { understand, alike, correct, TASTES } = require('./foodWords');
const { getSold } = require('./popularity');
const { remember } = require('../utils/remember');

const FAST = 30; // minutes
const MOST = 3000; // dishes looked at before the best are chosen
const getVocabulary = remember(() => discover.getVocabulary(), 5 * 60 * 1000);

/** What the apps need of a dish, without the working of the restaurant */
const show = (d, sold, from) => {
  const { opening_hours, paused, latitude, longitude, ...dish } = d;
  return { ...dish, open: !paused && isOpen(opening_hours), sold: sold.get(d.menu_item_id) ?? 0, distance_km: distanceKm(from, { latitude, longitude }) };
};

/** `wants` comes from `understand`, or from the assistant */
const findDishes = async (wants, { from = null, limit = 24, restaurantId = null } = {}) => {
  const words = await getVocabulary();
  const tastes = (wants.tastes ?? []).filter((t) => TASTES[t]);
  const groups = [...(wants.words ?? []).map((w) => alike(correct(w, words))), ...tastes.map((t) => TASTES[t].finds).filter((finds) => finds.length)];
  const base = { without: tastes.flatMap((t) => TASTES[t].not ?? []), minPrice: wants.min_price ?? null, maxPrice: wants.max_price ?? null, restaurantId };
  let exact = true;
  let found = await discover.searchDishes({ ...base, groups, limit: MOST });
  // Nothing has all of it: show what has some of it, and say so
  if (!found.length && groups.length > 1) {
    exact = false;
    found = await discover.searchDishes({ ...base, groups: [groups.flat()], limit: MOST });
  }
  const sold = await getSold();
  let dishes = found.map((d) => show(d, sold, from));
  if (wants.open) dishes = dishes.filter((d) => d.open);
  if (wants.fast) dishes = dishes.filter((d) => (d.average_delivery_time || 45) <= FAST);
  if (wants.rated) dishes = dishes.filter((d) => !d.rating_count || Number(d.rating) >= 4);

  const first = (wants.words ?? []).map((w) => correct(w, words));
  const score = (d) => (d.open ? 5 : 0) + first.filter((w) => d.name.toLowerCase().includes(w)).length * 4 + Math.log2(1 + d.sold)
    + (d.rating_count ? (Number(d.rating) - 3) * Math.min(1.5, d.rating_count / 4) : 0) - (d.distance_km ?? 0) * (wants.near ? 1 : 0.15);
  const order = wants.cheap ? (a, b) => Number(a.price) - Number(b.price) : (a, b) => score(b) - score(a);
  dishes.sort((a, b) => Number(b.open) - Number(a.open) || order(a, b));
  return { dishes: dishes.slice(0, limit), total: dishes.length, exact };
};

/** A sentence from a person, answered with dishes and with what was understood */
const search = async (text, options) => {
  const wants = understand(text);
  return { wants, ...await findDishes(wants, options) };
};

/** Everything on all menus that are open now. Half a minute old at most: an order is checked again anyway. */
const getOpenDishes = remember(async () => {
  const [rows, sold] = await Promise.all([discover.searchDishes({ limit: 20000 }), getSold()]);
  return rows.map((d) => ({ ...show(d, sold, null), at: { latitude: d.latitude, longitude: d.longitude } })).filter((d) => d.open).sort((a, b) => b.sold - a.sold);
}, 30 * 1000);

const popular = async (limit = 8) => {
  const dishes = (await getOpenDishes()).map(({ at, ...d }) => d);
  const places = new Map();
  return dishes.filter((d) => {
    const n = places.get(d.restaurant_id) ?? 0;
    places.set(d.restaurant_id, n + 1);
    return n < 2;
  }).slice(0, limit);
};

module.exports = { popular, getOpenDishes, search, findDishes, show };
