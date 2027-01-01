// controllers/orderController.js
const { useAddress } = require('../queries/customerQueries');
const { orderChanged } = require('../services/live');
const { arrivesIn } = require('../services/dispatch');
const orderQueries = require('../queries/orderQueries');
const { FlowError, WITH_RIDER, cancelByCustomer, moveByOffice, moveByRestaurant } = require('../services/orderFlow');
const { OrderError, placeOrder, quoteOrder } = require('../services/ordering');
const { isAdmin, managesRestaurant, canAccessOrder, forbidden } = require('../utils/access');
const { validPosition } = require('../utils/position');

const ORDER_STATUSES = ['pending', 'confirmed', 'preparing', 'ready', 'on_the_way', 'delivered', 'cancelled'];
const PAYMENT_STATUSES = ['pending', 'paid', 'failed', 'refunded'];

const text = (value, max) => (typeof value === 'string' ? value.trim().slice(0, max) || null : null);

const validItems = (items) =>
  Array.isArray(items) && items.length > 0 && items.length <= 50 &&
  items.every((item) =>
    Number.isInteger(item?.menu_item_id) && item.menu_item_id > 0 &&
    Number.isInteger(item.quantity) && item.quantity >= 1 && item.quantity <= 99 &&
    (item.choices === undefined || (Array.isArray(item.choices) && item.choices.length <= 100 && item.choices.every((c) => typeof c === 'string'))));

// The customer only says what they want, where, and how they pay. Prices, fees,
// discounts and statuses are decided by services/ordering.js.
const readOrder = (req) => ({
  customerId: req.user.userId,
  restaurantId: Number(req.params.restaurantId),
  items: req.body.items.map((i) => ({ menu_item_id: i.menu_item_id, quantity: i.quantity, choices: i.choices, note: text(i.note, 200) })),
  promoCode: text(req.body.promoCode, 40)?.toUpperCase() ?? null,
});
const answer = (work, name) => async (req, res) => {
  try {
    if (!validItems(req.body.items)) return res.status(400).json({ message: 'Your cart is empty or contains invalid quantities' });
    await work(req, res);
  } catch (error) {
    if (error instanceof OrderError) return res.status(400).json({ message: error.message });
    console.error(`${name}:`, error.message);
    res.status(500).json({ message: 'Error creating order' });
  }
};

// What would this cost? Nothing is saved.
const quote = answer(async (req, res) => res.json(await quoteOrder(readOrder(req))), 'quote');

const createOrder = answer(async (req, res) => {
  const { latitude, longitude, paymentMethod = 'chapa', requestId } = req.body;
  const address = typeof req.body.deliveryAddress === 'string' ? req.body.deliveryAddress.trim() : '';
  if (!address || address.length > 500) return res.status(400).json({ message: 'Please enter a delivery address' });
  if (!['chapa', 'cash'].includes(paymentMethod)) return res.status(400).json({ message: 'Unknown way to pay' });
  const placed = validPosition(latitude, longitude);
  const { order, isNew } = await placeOrder({
    ...readOrder(req), paymentMethod, expected: Number.isFinite(Number(req.body.total)) && req.body.total !== undefined ? Number(req.body.total) : null,
    requestId: typeof requestId === 'string' && /^[\w-]{8,64}$/.test(requestId) ? requestId : null,
    address: { address, note: text(req.body.note, 300), latitude: placed ? latitude : null, longitude: placed ? longitude : null },
  });
  if (Number.isInteger(req.body.addressId)) await useAddress(req.user.userId, req.body.addressId);
  const { commission, ...shown } = order; // not the customer's business
  res.status(isNew ? 201 : 200).json(shown);
}, 'createOrder');

// Get an order by ID
const getOrder = async (req, res) => {
  try {
    const orderId = req.params.id;
    const order = await orderQueries.getOrderById(orderId);
    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }
    if (!(await canAccessOrder(req.user, order))) return forbidden(res);
    const details = await orderQueries.getOrderDetails(order.order_id);
    // What the platform keeps is between the office and the restaurant
    if (order.customer_id === req.user.userId || order.rider_id === req.user.userId) delete details.commission;
    const at = (latitude, longitude) => ({ latitude, longitude });
    details.arrives_in = arrivesIn(at(details.rider_latitude, details.rider_longitude), at(details.latitude, details.longitude));
    // How to reach the customer is the rider's business only while the delivery lasts
    if (order.rider_id === req.user.userId && !WITH_RIDER.includes(order.order_status)) for (const field of ['note', 'latitude', 'longitude']) details[field] = null;
    res.json(details);
  } catch (error) {
    console.error('getOrder:', error.message);
    res.status(500).json({ message: 'Error fetching order', error });
  }
};

// Get all orders for a restaurant
const getOrdersForRestaurant = async (req, res) => {
  const { restaurantId } = req.params;
  try {
    if (!isAdmin(req.user) && !(await managesRestaurant(req.user, restaurantId))) return forbidden(res);
    const active = req.query.active === 'true';
    const before = Number.parseInt(req.query.before, 10) || null;
    const orders = await orderQueries.getOrdersByRestaurant(restaurantId, { active, before, limit: active ? 200 : 100 });
    res.json(orders);
  } catch (error) {
    console.error('getOrdersForRestaurant:', error.message);
    res.status(500).json({ error: 'Error fetching orders' });
  }
};


// Move an order on, or cancel it with a reason. Who may do what is in services/orderFlow.js.
const updateOrderStatus = async (req, res) => {
  try {
    const { order_status } = req.body;
    if (!ORDER_STATUSES.includes(order_status)) return res.status(400).json({ message: 'Invalid order status' });
    const order = await orderQueries.getOrderById(req.params.id);
    if (!order) return res.status(404).json({ message: 'Order not found' });
    const reason = text(req.body.reason, 200);
    if (isAdmin(req.user)) return res.json(await moveByOffice(order, order_status, reason));
    if (!(await managesRestaurant(req.user, order.restaurant_id))) return forbidden(res);
    if (['pending', 'on_the_way', 'delivered'].includes(order_status)) return forbidden(res);
    res.json(await moveByRestaurant(order, order_status, reason));
  } catch (error) {
    if (error instanceof FlowError) return res.status(409).json({ message: error.message });
    console.error('Error updating order status:', error.message);
    res.status(500).json({ message: 'Error updating order status' });
  }
};

// The customer changed their mind
const cancelOrder = async (req, res) => {
  try {
    const order = await orderQueries.getOrderById(req.params.id);
    if (!order || order.customer_id !== req.user.userId) return res.status(404).json({ message: 'Order not found' });
    const { order_id, order_status, payment_status } = await cancelByCustomer(order);
    res.json({ order_id, order_status, payment_status });
  } catch (error) {
    if (error instanceof FlowError) return res.status(409).json({ message: error.message });
    console.error('cancelOrder:', error.message);
    res.status(500).json({ message: 'Error cancelling the order' });
  }
};

// Delete an order
const deleteOrder = async (req, res) => {
  try {
    const order = await orderQueries.getOrderById(req.params.id);
    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }
    if (!isAdmin(req.user) && !(await managesRestaurant(req.user, order.restaurant_id))) return forbidden(res);
    if (!(await orderQueries.deleteOrder(order.order_id))) {
      return res.status(409).json({ message: 'This order was paid, or a payment was started. Cancel it instead.' });
    }
    res.json({ message: 'Order deleted' });
  } catch (error) {
    console.error('deleteOrder:', error.message);
    res.status(500).json({ message: 'Error deleting order', error });
  }
};

// List all orders for a customer
const listOrdersForCustomer = async (req, res) => {
  try {
    const customerId = req.user.userId;
    const orders = await orderQueries.listOrdersForCustomer(customerId);
    res.json(orders.map(({ commission, ...order }) => order));
  } catch (error) {
    console.error('listOrdersForCustomer:', error.message);
    res.status(500).json({ message: 'Error fetching orders', error });
  }
};


// Update payment status
const updatePaymentStatus = async (req, res) => {
  try {
    const orderId = req.params.id;
    const { payment_status } = req.body;
    if (!PAYMENT_STATUSES.includes(payment_status)) {
      return res.status(400).json({ message: 'Invalid payment status' });
    }
    const updatedOrder = await orderQueries.updatePaymentStatus(orderId, payment_status);
    if (!updatedOrder) {
      return res.status(404).json({ message: 'Order not found' });
    }
    orderChanged(updatedOrder);
    res.json(updatedOrder);
  } catch (error) {
    console.error('updatePaymentStatus:', error.message);
    res.status(500).json({ message: 'Error updating payment status', error });
  }
};

module.exports = {
  quote,
  createOrder,
  cancelOrder,
  getOrder,
  getOrdersForRestaurant,
  updateOrderStatus,
  deleteOrder,
  listOrdersForCustomer,
  updatePaymentStatus,
};
