// What we know about each payment at Chapa. Money is only believed after this server asked Chapa for it.
const crypto = require('crypto');
const { query, pool } = require('../config/db');
const chapa = require('./chapa');
const { orderChanged } = require('./live');

const CURRENCY = 'ETB';
/** An order that is not paid in this time is cancelled: its prices, dishes and promo code are not held for ever */
const PAY_WITHIN = "INTERVAL '1 hour'";

// Our references look like gd-<order id>-<random>
const newReference = (orderId) => `gd-${orderId}-${crypto.randomBytes(8).toString('hex')}`;
const isReference = (text) => typeof text === 'string' && /^gd-\d{1,9}-[0-9a-f]{16}$/.test(text);

const orderOf = async (orderId) => (await query('SELECT * FROM Orders WHERE order_id = $1', [orderId])).rows[0];

/** Kept before the customer sees Chapa's page, so no payment can come in that we do not know */
const recordAttempt = async (order) => {
  const reference = newReference(order.order_id);
  await query('INSERT INTO Payments (reference, order_id, amount) VALUES ($1, $2, $3)', [reference, order.order_id, order.total_price]);
  return reference;
};

/** Asks Chapa about one payment and records it. Returns the order as it is now, or null when we do not know the payment. */
const confirmPayment = async (reference) => {
  const { rows: [attempt] } = await query('SELECT * FROM Payments WHERE reference = $1', [reference]);
  if (!attempt) return null;
  if (attempt.status !== 'pending') return orderOf(attempt.order_id);

  let payment;
  try {
    payment = (await chapa.get(`/transaction/verify/${reference}`)).data.data;
  } catch (error) {
    // Chapa answers 4xx for a transaction the customer hasn't completed
    if (!error.response || error.response.status >= 500) throw error;
  }
  const arrived = payment?.status === 'success' && payment.tx_ref === reference && payment.currency === CURRENCY && Number(payment.amount) >= Number(attempt.amount);
  if (!arrived) {
    await query('UPDATE Payments SET checked_at = CURRENT_TIMESTAMP WHERE reference = $1', [reference]);
    return orderOf(attempt.order_id);
  }

  const db = await pool.connect();
  try {
    await db.query('BEGIN');
    const { rows: [order] } = await db.query('SELECT * FROM Orders WHERE order_id = $1 FOR UPDATE', [attempt.order_id]);
    const { rows: [now] } = await db.query('SELECT status FROM Payments WHERE reference = $1', [reference]);
    if (now.status !== 'pending') { // another check was faster
      await db.query('COMMIT');
      return order;
    }
    // A cancelled order becomes "cancelled and paid", which the office sees as a refund to make
    const first = ['pending', 'failed'].includes(order.payment_status);
    await db.query('UPDATE Payments SET status = $2, checked_at = CURRENT_TIMESTAMP WHERE reference = $1', [reference, first ? 'paid' : 'extra']);
    const { rows: [updated] } = first
      ? await db.query("UPDATE Orders SET payment_status = 'paid', payment_ref = $2 WHERE order_id = $1 RETURNING *", [order.order_id, reference])
      : { rows: [order] };
    await db.query('COMMIT');
    if (first) orderChanged(updated);
    if (!first) console.warn(`Order ${order.order_id} was paid twice: ${reference} has to go back`);
    return updated;
  } catch (error) {
    await db.query('ROLLBACK');
    throw error;
  } finally {
    db.release();
  }
};

/** Checks everything that was started for an order: the first try may have gone through after all */
const checkOrder = async (order) => {
  const { rows } = await query("SELECT reference FROM Payments WHERE order_id = $1 AND status = 'pending' ORDER BY created_at DESC LIMIT 10", [order.order_id]);
  let now = order;
  for (const { reference } of rows) now = await confirmPayment(reference);
  return now;
};

/** Chapa tells us when somebody paid, but a call can get lost. Looks again for a day, less often as time passes. */
const followPayments = async () => {
  const { rows } = await query(
    `SELECT reference FROM Payments WHERE status = 'pending' AND created_at BETWEEN LOCALTIMESTAMP - INTERVAL '1 day' AND LOCALTIMESTAMP - INTERVAL '3 minutes'
       AND (checked_at IS NULL OR LOCALTIMESTAMP - checked_at > (checked_at - created_at) / 2)
     ORDER BY checked_at NULLS FIRST LIMIT 30`
  );
  for (const { reference } of rows) await confirmPayment(reference).catch((error) => console.error(`Payment ${reference}:`, error.message));
};

/** Not while somebody may be on Chapa's page. Money that still comes in later is refunded like any cancelled order. */
const cancelUnpaid = () => query(
  `UPDATE Orders o SET order_status = 'cancelled', cancel_reason = 'Not paid in time', updated_at = CURRENT_TIMESTAMP
   WHERE order_status = 'pending' AND NOT placed AND order_time < LOCALTIMESTAMP - ${PAY_WITHIN}
     AND NOT EXISTS (SELECT 1 FROM Payments p WHERE p.order_id = o.order_id AND p.created_at > LOCALTIMESTAMP - INTERVAL '30 minutes')`
);

const isTooOld = async (orderId) =>
  (await query(`SELECT order_time < LOCALTIMESTAMP - ${PAY_WITHIN} AS old FROM Orders WHERE order_id = $1`, [orderId])).rows[0].old;

module.exports = { CURRENCY, isReference, recordAttempt, confirmPayment, checkOrder, followPayments, cancelUnpaid, isTooOld };
