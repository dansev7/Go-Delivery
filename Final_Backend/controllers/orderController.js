// controllers/orderController.js
const orderQueries = require('../queries/orderQueries');
const { orderMoved } = require('../utils/push');
const { isAdmin, managesRestaurant, canAccessOrder, forbidden } = require('../utils/access');

const ORDER_STATUSES = ['pending', 'confirmed', 'preparing', 'on_the_way', 'delivered', 'cancelled'];
const PAYMENT_STATUSES = ['pending', 'paid', 'failed', 'refunded'];
// What a restaurant may set, and while the order is still in the restaurant's hands
const MANAGER_STATUSES = ['pending', 'confirmed', 'preparing', 'cancelled'];
const MANAGER_EDITABLE = ['pending', 'confirmed', 'preparing'];

const validItems = (items) =>
  Array.isArray(items) && items.length > 0 && items.length <= 50 &&
  items.every((item) =>
    Number.isInteger(item?.menu_item_id) && item.menu_item_id > 0 &&
    Number.isInteger(item.quantity) && item.quantity >= 1 && item.quantity <= 99);

// Create a new order. The customer only says what they want and where: the
// price, delivery fee and statuses are decided here.
const createOrder = async (req, res) => {
  try {
    const { items } = req.body;
    const deliveryAddress = typeof req.body.deliveryAddress === 'string' ? req.body.deliveryAddress.trim() : '';
    if (!validItems(items)) {
      return res.status(400).json({ message: 'Your cart is empty or contains invalid quantities' });
    }
    if (!deliveryAddress || deliveryAddress.length > 500) {
      return res.status(400).json({ message: 'Please enter a delivery address' });
    }

    const { order, error } = await orderQueries.createOrder(
      req.user.userId, Number(req.params.restaurantId), items, deliveryAddress
    );
    if (error) return res.status(400).json({ message: error });
    res.status(201).json(order);
  } catch (error) {
    console.error('Error creating order:', error.message);
    res.status(500).json({ message: 'Error creating order' });
  }
};


// Get an order by ID
const getOrder = async (req, res) => {
  try {
    const orderId = req.params.id;
    const order = await orderQueries.getOrderById(orderId);
    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }
    if (!(await canAccessOrder(req.user, order))) return forbidden(res);
    res.json(await orderQueries.getOrderDetails(order.order_id));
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


// Update order status. Admins can set anything; a restaurant can only move its
// own orders, and only until a rider has picked them up.
const updateOrderStatus = async (req, res) => {
  try {
    const orderId = req.params.id;
    const { order_status } = req.body;
    if (!ORDER_STATUSES.includes(order_status)) {
      return res.status(400).json({ message: 'Invalid order status' });
    }
    const order = await orderQueries.getOrderById(orderId);
    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    let allowedFrom = null;
    if (!isAdmin(req.user)) {
      if (!(await managesRestaurant(req.user, order.restaurant_id)) || !MANAGER_STATUSES.includes(order_status)) {
        return forbidden(res);
      }
      if (['confirmed', 'preparing'].includes(order_status) && order.payment_status !== 'paid') {
        return res.status(409).json({ message: 'This order has not been paid yet' });
      }
      allowedFrom = MANAGER_EDITABLE;
    }

    const updatedOrder = await orderQueries.updateOrderStatus(orderId, order_status, allowedFrom);
    if (!updatedOrder) {
      return res.status(409).json({ message: `This order is already ${order.order_status} and can no longer be changed` });
    }
    orderMoved(updatedOrder, order.order_status);
    res.json(updatedOrder);
  } catch (error) {
    console.error('Error updating order status:', error.message);
    res.status(500).json({ message: 'Error updating order status' });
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
      return res.status(409).json({ message: 'Only unpaid orders that are pending or cancelled can be deleted' });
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
    res.json(orders);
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
    res.json(updatedOrder);
  } catch (error) {
    console.error('updatePaymentStatus:', error.message);
    res.status(500).json({ message: 'Error updating payment status', error });
  }
};

module.exports = {
  createOrder,
  getOrder,
  getOrdersForRestaurant,
  updateOrderStatus,
  deleteOrder,
  listOrdersForCustomer,
  updatePaymentStatus,
};
