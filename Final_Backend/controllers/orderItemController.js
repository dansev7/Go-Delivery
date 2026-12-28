const orderItemQueries = require('../queries/orderItemQueries');
const orderQueries = require('../queries/orderQueries');
const { canAccessOrder, forbidden } = require('../utils/access');

// Get all order items with food image for a specific order
const getOrderItemsWithImage = async (req, res) => {
  try {
    const { orderId } = req.params;

    const order = await orderQueries.getOrderById(orderId);
    if (!order) return res.status(404).json({ message: 'Order not found' });
    if (!(await canAccessOrder(req.user, order))) return forbidden(res);

    const orderItems = await orderItemQueries.getOrderItemsWithImage(orderId);
    res.status(200).json(orderItems);
  } catch (error) {
    console.error('getOrderItemsWithImage:', error.message);
    res.status(500).json({ message: 'Error fetching order items', error });
  }
};

module.exports = {
  getOrderItemsWithImage,
};
