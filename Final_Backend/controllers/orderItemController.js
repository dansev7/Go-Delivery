const orderItemQueries = require('../queries/orderItemQueries');
const orderQueries = require('../queries/orderQueries');
const { isAdmin, managesRestaurant, canAccessOrder, forbidden } = require('../utils/access');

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

const getOrderItemsForCustomer = async (req, res) => {
  try {
        const {customerId} = req.params;
        const orderItems = await orderItemQueries.getOrderItemsForCustomer(customerId);
        res.status(200).json(orderItems);
  } catch (error) {
    console.error('getOrderItemsForCustomer:', error.message);
    res.status(500).json({message : 'Error fetching customers order items : ', error});
  }
}

// Get all order items for a specific customer
const getAllOrderItemsForCustomer = async (req, res) => {
  try {
    const customerId = req.user.userId;

    const orderItems = await orderItemQueries.getOrderItemsForCustomer(customerId);
    res.status(200).json(orderItems);
  } catch (error) {
    console.error('getAllOrderItemsForCustomer:', error.message);
    res.status(500).json({ message: 'Error fetching customer order items', error });
  }
};


// Get all order items for a specific restaurant
const getOrderItemsForRestaurant = async (req, res) => {
  try {
    const restaurantId = req.params.restaurantId;

    if (!isAdmin(req.user) && !(await managesRestaurant(req.user, restaurantId))) return forbidden(res);

    const orderItems = await orderItemQueries.getOrderItemsForRestaurant(restaurantId);
    res.status(200).json(orderItems);
  } catch (error) {
    console.error('getOrderItemsForRestaurant:', error.message);
    res.status(500).json({ message: 'Error fetching restaurant order items', error });
  }
};

module.exports = {
  getOrderItemsWithImage,
  getAllOrderItemsForCustomer,
  getOrderItemsForRestaurant,
  getOrderItemsForCustomer,
};
