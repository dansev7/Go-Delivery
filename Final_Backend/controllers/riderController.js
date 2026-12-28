const riderQueries = require('../queries/riderQueries');
const orderQueries = require('../queries/orderQueries');
const userQueries = require('../queries/userQueries');
const { query } = require('../config/db');
const { orderMoved } = require('../utils/push');
const {
  validateVehicleType,
  validateRiderStatus,
  validateAddress,
  ValidationError,
  RIDER_STATUS,
  VEHICLE_TYPES
} = require('../utils/validation');

// Professional validation middleware
const validateRiderData = (req, res, next) => {
  try {
    const { vehicle_type, status = RIDER_STATUS[0], location } = req.body;
    const validatedData = {};

    // Validate vehicle type
    validatedData.vehicle_type = validateVehicleType(vehicle_type);

    // Validate status (optional, defaults to 'available')
    if (status) {
      validatedData.status = validateRiderStatus(status);
    } else {
      validatedData.status = 'available';
    }

    // Validate location
    validatedData.location = validateAddress(location, 'location');

    // Attach validated data to request
    req.validatedData = validatedData;
    next();
  } catch (error) {
    if (error instanceof ValidationError) {
      return res.status(400).json({
        success: false,
        message: error.message,
        field: error.field,
        code: error.code
      });
    }
    next(error);
  }
};


// Get rider details by rider ID (Professional SaaS approach)
const getRiderById = async (req, res) => {
  try {
    const riderId = parseInt(req.params.riderId);
    
    if (isNaN(riderId) || riderId <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Invalid rider ID format',
        code: 'INVALID_RIDER_ID'
      });
    }

    const rider = await riderQueries.getRiderById(riderId);
    
    if (!rider) {
      return res.status(404).json({
        success: false,
        message: 'Rider not found',
        code: 'RIDER_NOT_FOUND'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Rider retrieved successfully',
      data: rider,
      code: 'RIDER_FOUND'
    });
  } catch (error) {
    console.error('Error fetching rider:', error.message);
    res.status(500).json({
      success: false,
      message: 'Internal server error while fetching rider',
      code: 'SERVER_ERROR'
    });
  }
};

// Update rider's status (Professional SaaS approach)
const updateRider = async (req, res) => {
  try {
    const { vehicle_type, status, location } = req.validatedData;
    const rider = await riderQueries.updateRider(req.params.riderId, vehicle_type, status, location);
    if (!rider) {
      return res.status(404).json({ message: 'Rider not found' });
    }
    res.json(rider);
  } catch (error) {
    console.error('Error updating rider:', error.message);
    res.status(500).json({ message: 'Error updating rider' });
  }
};

const updateRiderStatus = async (req, res) => {
  try {
    const riderId = parseInt(req.params.riderId);
    const { status, current_orders = 0 } = req.body;

    // Validation
    if (isNaN(riderId) || riderId <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Invalid rider ID format',
        code: 'INVALID_RIDER_ID'
      });
    }

    if (!status || !Object.values(RIDER_STATUS).includes(status.toLowerCase())) {
      return res.status(400).json({
        success: false,
        message: `Invalid status. Must be one of: ${Object.values(RIDER_STATUS).join(', ')}`,
        code: 'INVALID_STATUS'
      });
    }

    if (isNaN(current_orders) || current_orders < 0) {
      return res.status(400).json({
        success: false,
        message: 'Current orders must be a non-negative number',
        code: 'INVALID_CURRENT_ORDERS'
      });
    }

    // Check if rider exists
    const existingRider = await riderQueries.getRiderById(riderId);
    if (!existingRider) {
      return res.status(404).json({
        success: false,
        message: 'Rider not found',
        code: 'RIDER_NOT_FOUND'
      });
    }

    const updatedRider = await riderQueries.updateRiderStatus(riderId, status.toLowerCase(), current_orders);
    
    res.status(200).json({
      success: true,
      message: 'Rider status updated successfully',
      data: updatedRider,
      code: 'STATUS_UPDATED'
    });
  } catch (error) {
    console.error('Error updating rider status:', error.message);
    res.status(500).json({
      success: false,
      message: 'Internal server error while updating rider status',
      code: 'SERVER_ERROR'
    });
  }
};


// Get every rider, with name and phone (plain array, used by the admin panel)
const getAllRiders = async (req, res) => {
  try {
    const riders = await riderQueries.getAllRiders();
    res.status(200).json(riders);
  } catch (error) {
    console.error('Error fetching riders:', error.message);
    res.status(500).json({
      success: false,
      message: 'Internal server error while fetching riders',
      code: 'SERVER_ERROR'
    });
  }
};

// Delete rider (Professional SaaS approach)
const deleteRider = async (req, res) => {
  try {
    const riderId = parseInt(req.params.riderId);
    
    if (isNaN(riderId) || riderId <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Invalid rider ID format',
        code: 'INVALID_RIDER_ID'
      });
    }

    // Check if rider exists
    const existingRider = await riderQueries.getRiderById(riderId);
    if (!existingRider) {
      return res.status(404).json({
        success: false,
        message: 'Rider not found',
        code: 'RIDER_NOT_FOUND'
      });
    }

    await riderQueries.deleteRider(riderId);
    
    res.status(200).json({
      success: true,
      message: 'Rider deleted successfully',
      code: 'RIDER_DELETED'
    });
  } catch (error) {
    console.error('Error deleting rider:', error.message);
    res.status(500).json({
      success: false,
      message: 'Internal server error while deleting rider',
      code: 'SERVER_ERROR'
    });
  }
};

// Get available orders
const getAvailableOrders = async (req, res) => {
  try {
    res.json(await riderQueries.getAvailableOrders());
  } catch (error) {
    console.error('Error fetching available orders:', error.message);
    res.status(500).json({ message: 'Error fetching available orders' });
  }
};

const getAcceptedOrders = async (req, res) => {
  try {
    res.json(await riderQueries.getOrdersOfRider(req.user.userId, 'on_the_way'));
  } catch (error) {
    console.error('Error fetching accepted orders:', error.message);
    res.status(500).json({ message: 'Error fetching accepted orders' });
  }
};

// Get Delivered Orders for a specific rider
const getDeliveredOrders = async (req, res) => {
  try {
    res.json(await riderQueries.getOrdersOfRider(req.user.userId, 'delivered', {
      page: Math.min(10000, Math.max(1, Number.parseInt(req.query.page, 10) || 1)),
    }));
  } catch (error) {
    console.error('Error fetching delivered orders:', error.message);
    res.status(500).json({ message: 'Error fetching delivered orders' });
  }
};


// Accept an order, assign the rider, update order status, and return order details
const acceptOrder = async (req, res) => {
  try {
    const rider_id = req.user.userId; // Get rider ID from the authenticated user
    if (!(await riderQueries.getRiderById(rider_id))) {
      return res.status(403).json({ message: 'Complete your rider registration before accepting orders' });
    }

    const order = await orderQueries.assignRiderToOrder(req.params.order_id, rider_id);
    if (!order) {
      return res.status(409).json({ message: 'Order is either not available or has already been assigned' });
    }

    orderMoved(order);
    const { rows: [restaurant] } = await query(
      `SELECT r.name, u.phone_number
       FROM Restaurants r JOIN Users u ON r.manager_id = u.user_id
       WHERE r.restaurant_id = $1`,
      [order.restaurant_id]
    );
    res.status(200).json({
      message: 'Order accepted and assigned to rider',
      order_id: order.order_id,
      delivery_fee: order.delivery_fee,
      total_price: order.total_price,
      name: restaurant.name,
      phone_number: restaurant.phone_number
    });
  } catch (error) {
    console.error('Error accepting order:', error.message);
    res.status(500).json({ message: 'Error accepting order' });
  }
};

// Mark an order as completed
const completeOrder = async (req, res) => {
  try {
    const order_id = req.params.order_id;
    const rider_id = req.user.userId; // Get rider ID from the authenticated user

    // Only the rider who accepted the order can complete it
    const result = await orderQueries.updateOrderStatusQuery(order_id, rider_id, 'delivered');
    
    if (result.rowCount === 0) {
      return res.status(400).json({ message: 'Order is not assigned to you or has not been accepted' });
    }

    orderMoved(result.rows[0], 'on_the_way');
    res.status(200).json({ message: 'Order completed successfully' });
  } catch (error) {
    console.error('Error completing order:', error);
    res.status(500).json({ message: 'Error completing order', error });
  }
};

module.exports = {
  updateRider,
  validateRiderData,
  getRiderById,
  updateRiderStatus,
  deleteRider,
  getAllRiders,
  getAvailableOrders,
  acceptOrder,
  completeOrder,
  getAcceptedOrders,
  getDeliveredOrders,
  RIDER_STATUS,
  VEHICLE_TYPES
};
