// What an order costs and whether it can be placed. The same calculation answers "what would
// this cost?" and places the order, and the app sends the total it showed, so a customer never
// pays something else than was shown.
const { pool } = require('../config/db');
const { isOpen } = require('../utils/hours');
const { orderChanged } = require('./live');
const { pickChoices } = require('./options');
const { getSettings } = require('./settings');

/** Something the customer can read and act on */
class OrderError extends Error {}

const cents = (value) => Math.round(Number(value) * 100);
const birr = (value) => (value / 100).toFixed(2);
const show = (value) => `${(value / 100).toLocaleString('en', { maximumFractionDigits: 2 })} Br`;

const LIVE = "order_status IN ('pending', 'confirmed', 'preparing', 'ready', 'on_the_way')";

/** The discount in cents, or a reason why the code does not count */
const checkPromo = async (db, { code, customerId, food, lock }) => {
  const { rows: [promo] } = await db.query(
    `SELECT *, (starts_at IS NULL OR starts_at <= LOCALTIMESTAMP) AND (ends_at IS NULL OR ends_at > LOCALTIMESTAMP) AS running
     FROM PromoCodes WHERE code = $1 ${lock ? 'FOR UPDATE' : ''}`,
    [code]
  );
  if (!promo || !promo.active) return { error: 'This code does not exist' };
  if (!promo.running) return { error: 'This code is not valid now' };
  if (food < cents(promo.min_order)) return { error: `This code needs an order of at least ${show(cents(promo.min_order))}` };
  // An order that stays unpaid is cancelled after a while (services/payments.js) and gives the code back
  const { rows: [used] } = await db.query(
    `SELECT COUNT(*)::int AS total, COUNT(*) FILTER (WHERE customer_id = $2)::int AS mine FROM Orders
     WHERE promo_code = $1 AND order_status <> 'cancelled'`,
    [code, customerId]
  );
  if (promo.max_uses && used.total >= promo.max_uses) return { error: 'This code is used up' };
  if (used.mine >= promo.per_customer) return { error: 'You have already used this code' };
  let discount = promo.percent ? Math.round((food * promo.percent) / 100) : cents(promo.amount);
  if (promo.max_discount) discount = Math.min(discount, cents(promo.max_discount));
  return { discount: Math.min(discount, food - 100) }; // at least 1 Br stays: nobody can pay nothing
};

/** Everything an order costs. Throws an OrderError when it cannot be ordered at all. */
const priceOrder = async (db, { customerId, restaurantId, items, promoCode, lock = false }) => {
  const { rows: [restaurant] } = await db.query(
    `SELECT restaurant_id, opening_hours, paused_until > LOCALTIMESTAMP AS paused FROM Restaurants WHERE restaurant_id = $1 AND deleted_at IS NULL`,
    [restaurantId]
  );
  if (!restaurant) throw new OrderError('This restaurant does not take orders any more');
  if (!isOpen(restaurant.opening_hours)) throw new OrderError('The restaurant is closed now. Please order when it is open.');
  if (restaurant.paused) throw new OrderError('The restaurant is very busy and takes no new orders right now. Please try again later.');

  const { rows: dishes } = await db.query(
    `SELECT menu_item_id, name, price, options FROM MenuItems
     WHERE restaurant_id = $1 AND menu_item_id = ANY($2) AND availability_status IS NOT FALSE AND deleted_at IS NULL`,
    [restaurantId, items.map((i) => i.menu_item_id)]
  );
  const lines = items.map((item) => {
    const dish = dishes.find((d) => d.menu_item_id === item.menu_item_id);
    if (!dish) throw new OrderError('Some items are no longer available from this restaurant');
    const { chosen, cents: extra, error } = pickChoices(dish, item.choices ?? []);
    if (error) throw new OrderError(error);
    return { menu_item_id: dish.menu_item_id, quantity: item.quantity, price: cents(dish.price) + extra, options: chosen, note: item.note ?? null };
  });

  const settings = await getSettings(db);
  const food = lines.reduce((sum, l) => sum + l.price * l.quantity, 0);
  if (food < cents(settings.min_order)) throw new OrderError(`The smallest order is ${show(cents(settings.min_order))}`);
  const promo = promoCode ? await checkPromo(db, { code: promoCode, customerId, food, lock }) : {};
  const discount = promo.discount ?? 0;
  const fee = cents(settings.customer_fee);
  const total = food - discount + fee;
  return {
    lines, food, discount, fee, total, promoError: promo.error ?? null,
    commission: Math.round((food * settings.commission_percent) / 100),
    riderFee: cents(settings.rider_fee),
    cash: settings.cash_enabled && total <= cents(settings.cash_limit),
  };
};

/** What the checkout page shows */
const quoteOrder = async (request) => {
  const p = await priceOrder(pool, request);
  return { food_price: birr(p.food), discount: birr(p.discount), customer_fee: birr(p.fee), total_price: birr(p.total), promo_error: p.promoError, cash: p.cash };
};

/** Places the order. Asking again with the same request id returns the order that already exists. */
const placeOrder = async ({ paymentMethod = 'chapa', address, requestId = null, expected = null, ...request }) => {
  const db = await pool.connect();
  try {
    await db.query('BEGIN');
    // One order at a time per customer: two requests at once cannot both pass the checks below
    const { rows: [customer] } = await db.query('SELECT phone_number FROM Users WHERE user_id = $1 FOR UPDATE', [request.customerId]);
    if (requestId) {
      const { rows: [existing] } = await db.query('SELECT * FROM Orders WHERE customer_id = $1 AND request_id = $2', [request.customerId, requestId]);
      if (existing) {
        await db.query('COMMIT');
        return { order: existing, isNew: false };
      }
    }
    const p = await priceOrder(db, { ...request, lock: true });
    if (p.promoError) throw new OrderError(p.promoError);
    if (expected !== null && cents(expected) !== p.total) throw new OrderError(`The price has changed to ${show(p.total)}. Please check your order again.`);
    if (paymentMethod === 'cash') {
      if (!p.cash) throw new OrderError('This order cannot be paid in cash. Please pay online.');
      if (!customer.phone_number) throw new OrderError('Please add your phone number to your profile to pay in cash');
      const { rowCount } = await db.query(`SELECT 1 FROM Orders WHERE customer_id = $1 AND payment_method = 'cash' AND ${LIVE} LIMIT 1`, [request.customerId]);
      if (rowCount) throw new OrderError('You already have a cash order on its way. Please wait for it, or pay online.');
    }
    const { rows: [order] } = await db.query(
      `INSERT INTO Orders (customer_id, restaurant_id, food_price, discount, customer_fee, total_price, commission, delivery_fee,
         promo_code, payment_method, delivery_address, note, latitude, longitude, request_id, order_status, payment_status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, 'pending', 'pending') RETURNING *`,
      [request.customerId, request.restaurantId, birr(p.food), birr(p.discount), birr(p.fee), birr(p.total), birr(p.commission), birr(p.riderFee),
        request.promoCode || null, paymentMethod, address.address, address.note, address.latitude, address.longitude, requestId]
    );
    for (const line of p.lines) {
      await db.query(
        'INSERT INTO OrderItems (order_id, menu_item_id, quantity, price, options, note) VALUES ($1, $2, $3, $4, $5, $6)',
        [order.order_id, line.menu_item_id, line.quantity, birr(line.price), JSON.stringify(line.options), line.note]
      );
    }
    await db.query('COMMIT');
    orderChanged(order);
    return { order, isNew: true };
  } catch (error) {
    await db.query('ROLLBACK');
    throw error;
  } finally {
    db.release();
  }
};

module.exports = { OrderError, quoteOrder, placeOrder };
