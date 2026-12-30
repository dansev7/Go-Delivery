// Customer payments through Chapa. An order only becomes "paid" after this
// server has asked Chapa about the transaction; nothing the app, the browser or
// a webhook says is trusted on its own.
const { query } = require('../config/db');
const orderQueries = require('../queries/orderQueries');
const chapa = require('../services/chapa');
const { isOpen } = require('../utils/hours');
const { checkRefund, checkExtraRefund } = require('../services/refunds');
const { CURRENCY, isReference, recordAttempt, confirmPayment, checkOrder, isTooOld } = require('../services/payments');

const PUBLIC_API_URL = (process.env.PUBLIC_API_URL || `http://localhost:${process.env.PORT || 5000}/api`).replace(/\/$/, '');

// Loads the order in the request and makes sure it belongs to the signed-in customer
const ownOrder = async (req, res, orderId) => {
  const order = /^\d{1,9}$/.test(orderId) ? await orderQueries.getOrderById(orderId) : null;
  if (!order || order.customer_id !== req.user.userId) {
    res.status(404).json({ message: 'Order not found' });
    return null;
  }
  return order;
};

// Start paying for an order: returns Chapa's checkout page
const initiatePayment = async (req, res) => {
  try {
    let order = await ownOrder(req, res, String(req.body.order_id));
    if (!order) return;

    // An earlier attempt may have gone through without the app noticing
    order = await checkOrder(order);
    if (order.payment_status === 'paid') {
      return res.json({ order_id: order.order_id, paymentStatus: 'paid' });
    }
    if (order.payment_method === 'cash') {
      return res.status(409).json({ message: 'This order is paid in cash at the door' });
    }
    if (order.order_status === 'cancelled') {
      return res.status(409).json({ message: 'This order was cancelled' });
    }
    if (await isTooOld(order.order_id)) {
      return res.status(409).json({ message: 'This order waited too long to be paid. Please order again.' });
    }

    // An order can wait unpaid for hours: the kitchen must still be there
    const { rows: [restaurant] } = await query('SELECT opening_hours, paused_until > LOCALTIMESTAMP AS paused FROM Restaurants WHERE restaurant_id = $1 AND deleted_at IS NULL', [order.restaurant_id]);
    if (!restaurant || restaurant.paused || !isOpen(restaurant.opening_hours)) {
      return res.status(409).json({ message: 'The restaurant is closed now. Please pay when it is open.' });
    }

    const reference = await recordAttempt(order);
    const [firstName, ...otherNames] = req.user.name.trim().split(/\s+/);
    const { data } = await chapa.post('/transaction/initialize', {
      amount: order.total_price,
      currency: CURRENCY,
      email: req.user.email,
      first_name: firstName,
      last_name: otherNames.join(' ') || firstName,
      tx_ref: reference,
      callback_url: `${PUBLIC_API_URL}/chapa/callback`,
      // The phone app closes its own page; the website comes back to the order
      return_url: req.body.from === 'web' && process.env.WEB_URL ? `${process.env.WEB_URL.replace(/\/$/, '')}/orders/${order.order_id}?paid=1` : `${PUBLIC_API_URL}/chapa/payment-success`
    });
    await query('UPDATE Orders SET payment_ref = $1 WHERE order_id = $2', [reference, order.order_id]);

    res.json({ order_id: order.order_id, checkout_url: data.data.checkout_url, paymentStatus: 'pending' });
  } catch (error) {
    const reason = error.response?.data?.message;
    console.error('Error initiating payment:', reason || error.message);
    if (error.response?.status === 400) {
      const details = typeof reason === 'string' ? reason : Object.values(reason || {}).flat().join(' ');
      return res.status(400).json({ message: `Chapa could not start the payment. ${details}`.trim() });
    }
    res.status(502).json({ message: 'The payment service is not available right now. Please try again.' });
  }
};

// The app calls this when the customer returns from the checkout page
const verifyPayment = async (req, res) => {
  try {
    const order = await ownOrder(req, res, req.params.orderId);
    if (!order) return;
    const current = await checkOrder(order);
    res.json({ order_id: current.order_id, payment_status: current.payment_status });
  } catch (error) {
    console.error('Error verifying payment:', error.message);
    res.status(502).json({ message: 'The payment could not be checked right now. Please try again.' });
  }
};

// Chapa's callback and webhook. They only tell us which transaction to look up.
const handleCallback = async (req, res) => {
  try {
    const reference = req.body?.tx_ref || req.body?.trx_ref || req.query.tx_ref || req.query.trx_ref;
    if (isReference(reference)) {
      const order = await confirmPayment(reference);
      if (order) await checkRefund(order); // the same address hears about refunds
      else console.error(`Chapa named a payment we do not know: ${reference}`);
      await checkExtraRefund(reference);
    }
    res.status(200).json({ received: true });
  } catch (error) {
    console.error('Payment callback failed:', error.message);
    res.status(500).json({ received: false }); // Chapa tries again
  }
};

module.exports = { initiatePayment, verifyPayment, handleCallback };
