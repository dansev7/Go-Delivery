// A cancelled order that was paid is refunded in full. The office starts it; Chapa sends the money.
const crypto = require('crypto');
const { query } = require('../config/db');
const chapa = require('./chapa');
const { moneyReturned } = require('./push');

const RUNNING = ['initiated', 'processing'];
class RefundError extends Error {}

const setRefund = async (orderId, status, ref) => (await query(
  `UPDATE Orders SET refund_status = $2, refund_ref = COALESCE($3, refund_ref), updated_at = CURRENT_TIMESTAMP,
     payment_status = CASE WHEN $2 = 'refunded' THEN 'refunded' ELSE payment_status END
   WHERE order_id = $1 RETURNING *`,
  [orderId, status, ref]
)).rows[0];

/** Asks Chapa how a refund is going and saves the answer */
const checkRefund = async (order) => {
  if (!order.refund_ref || !RUNNING.includes(order.refund_status)) return order;
  const { data } = await chapa.get(`/refund/${encodeURIComponent(order.refund_ref)}/verify`);
  const status = data.data?.status;
  if (![...RUNNING, 'refunded', 'reversed'].includes(status) || status === order.refund_status) return order;
  // Two checks at the same moment must not tell the customer twice
  const { rowCount } = await query('UPDATE Orders SET refund_status = $2 WHERE order_id = $1 AND refund_status = $3', [order.order_id, status, order.refund_status]);
  if (!rowCount) return order;
  const updated = await setRefund(order.order_id, status);
  if (status === 'refunded') moneyReturned(updated);
  return updated;
};

/** Sends all the money back. Throws a RefundError with the reason when that is not possible. */
const startRefund = async (orderId) => {
  // Only one request gets past this line, however often the button is pressed
  const { rows: [order] } = await query(
    `UPDATE Orders SET refund_status = 'sending', updated_at = CURRENT_TIMESTAMP
     WHERE order_id = $1 AND order_status = 'cancelled' AND payment_status = 'paid' AND payment_ref IS NOT NULL
       AND (refund_status IS NULL OR refund_status = 'reversed') RETURNING *`,
    [orderId]
  );
  if (!order) {
    const { rows: [now] } = await query('SELECT * FROM Orders WHERE order_id = $1', [orderId]);
    if (!now) throw new RefundError('Order not found');
    if (now.payment_status === 'refunded') throw new RefundError('This order is already refunded');
    if (now.order_status !== 'cancelled' || now.payment_status !== 'paid') throw new RefundError('Only cancelled orders that were paid can be refunded');
    if (!now.payment_ref) throw new RefundError('This order was not paid through Chapa. Return the money yourself, then record it here.');
    throw new RefundError('The refund was already requested');
  }

  let asked = false;
  try {
    // Chapa wants its own reference of the payment, not ours
    const { data: payment } = await chapa.get(`/transaction/verify/${order.payment_ref}`);
    const reference = payment.data?.reference || order.payment_ref;
    asked = true;
    const { data } = await chapa.post(`/refund/${encodeURIComponent(reference)}`, {
      reason: `Order ${orderId} was cancelled`,
      reference: `gdr-${orderId}-${crypto.randomBytes(6).toString('hex')}`,
    }); // no amount: Chapa returns everything
    const ref = data.data?.ref_id;
    if (!ref) throw new Error('Chapa answered without a refund reference');
    return await setRefund(orderId, 'initiated', ref);
  } catch (error) {
    const refused = error.response && error.response.status < 500;
    console.error(`Refund of order ${orderId}:`, error.response?.data?.message || error.message);
    if (!asked || refused) {
      // Nothing was sent, so it can be tried again
      await query("UPDATE Orders SET refund_status = NULL WHERE order_id = $1 AND refund_status = 'sending'", [orderId]);
      const reason = error.response?.data?.message;
      throw new RefundError(`Chapa did not make the refund. ${typeof reason === 'string' ? reason : 'Please try again.'}`);
    }
    // The money may be on its way: a second request could send it twice
    throw new RefundError('Chapa did not answer clearly. Look in the Chapa dashboard whether the refund is there before doing anything else.');
  }
};

/** Follows refunds that are under way. Chapa also calls us, but a call can get lost. */
const followRefunds = async () => {
  const { rows } = await query(`SELECT * FROM Orders WHERE refund_status IN ('initiated', 'processing') ORDER BY order_id LIMIT 50`)
    .catch((error) => { console.error('Following refunds:', error.message); return { rows: [] }; });
  for (const order of rows) await checkRefund(order).catch((error) => console.error(`Refund of order ${order.order_id}:`, error.message));
};

module.exports = { RefundError, startRefund, checkRefund, followRefunds };
