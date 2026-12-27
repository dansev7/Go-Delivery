const restaurantQueries = require('../queries/restaurantQueries');

const createRestaurant = async (req, res) => {
  try {
    const { name, location, phone_number, image, logo, opening_hours, average_delivery_time, category } = req.body;
    const managerId = req.user.userId; // Manager ID from the authenticated user

    // Check if the user has the role of restaurant_manager
    // if (req.user.role !== 'restaurant_manager') {
    //   return res.status(403).json({ message: 'Access denied. User is not a restaurant manager.' });
    // }

    const newRestaurant = await restaurantQueries.createRestaurant(
      name,
      location,
      phone_number,
      image,
      logo,
      opening_hours,
      average_delivery_time,
      managerId,
      category
    );

    res.status(201).json(newRestaurant);
  } catch (error) {
    console.error('createRestaurant:', error.message);
    res.status(500).json({ message: 'Error creating restaurant', error });
  }
};

const getRestaurant = async (req, res) => {
  try {
    const restaurantId = req.params.id;
    const restaurant = await restaurantQueries.getRestaurantById(restaurantId);
    if (!restaurant) {
      return res.status(404).json({ message: 'Restaurant not found' });
    }
    res.json(restaurant);
  } catch (error) {
    console.error('getRestaurant:', error.message);
    res.status(500).json({ message: 'Error fetching restaurant', error });
  }
};

const updateRestaurant = async (req, res) => {
  try {
    const restaurantId = req.params.id;
    const role = req.user.role;
    const updates = req.body;
    let updatedRestaurant;
    if(role === 'admin'){
      updatedRestaurant = await restaurantQueries.updateRestaurantAdmin(restaurantId, updates);
    } else if (role === 'restaurant_manager') {
      // For managers the id in the URL is their own user id
      if (Number(restaurantId) !== req.user.userId) {
        return res.status(403).json({ message: 'You can only edit your own restaurant' });
      }
      updatedRestaurant = await restaurantQueries.updateRestaurant(restaurantId, updates);
    }
    if (!updatedRestaurant) {
      return res.status(404).json({ message: 'Restaurant not found' });
    }
    res.json(updatedRestaurant);
  } catch (error) {
    console.error('updateRestaurant:', error.message);
    res.status(500).json({ message: 'Error updating restaurant', error });
  }
};

const deleteRestaurant = async (req, res) => {
  try {
    const restaurantId = req.params.id;
    const deletedRestaurant = await restaurantQueries.deleteRestaurant(restaurantId);
    if (!deletedRestaurant) {
      return res.status(404).json({ message: 'Restaurant not found' });
    }
    res.json({ message: 'Restaurant deleted successfully' });
  } catch (error) {
    console.error('deleteRestaurant:', error.message);
    res.status(500).json({ message: 'Error deleting restaurant', error });
  }
};

// Updated to fetch all restaurants for admin
const listRestaurants = async (req, res) => {
  try {
    // Managers get their own restaurant, everyone else all of them
    const managerId = req.user.role === 'restaurant_manager' ? req.user.userId : null;
    res.json(await restaurantQueries.listRestaurants(managerId));
  } catch (error) {
    console.error('Error listing restaurants:', error.message);
    res.status(500).json({ message: 'Error fetching restaurants' });
  }
};



// Fetch dashboard data for a specific restaurant
const getRestaurantDashboard = async (req, res) => {
  try {
    const managerId = req.user.userId; // Assuming the manager is authenticated

    // Check if the manager has a restaurant
    const restaurant = await restaurantQueries.getRestaurantByManager(managerId);

    if (!restaurant) {
      return res.status(200).json({
        isNewManager: true,  // Flag to indicate a new manager without a restaurant
        totalOrders: 0,
        pendingOrders: 0,
        completedOrders: 0,
        cancelledOrders: 0,
        totalRevenue: 0,
        popularFood: [],
        ordersByMonth: []
      });
    }

    // Fetch restaurant dashboard statistics if the restaurant exists
    const totalOrders = await restaurantQueries.getTotalOrders(managerId);
    const pendingOrders = await restaurantQueries.getPendingOrders(managerId);
    const completedOrders = await restaurantQueries.getCompletedOrders(managerId);
    const cancelledOrders = await restaurantQueries.getCancelledOrders(managerId);
    const totalRevenue = parseFloat(await restaurantQueries.getTotalRevenue(managerId)) || 0;
    const popularFood = await restaurantQueries.getPopularFood(managerId);
    const ordersByMonth = await restaurantQueries.getOrdersByDay(managerId);

    return res.status(200).json({
      isNewManager: false,  // Manager has a restaurant, load the dashboard normally
      restaurant,
      totalOrders,
      pendingOrders,
      completedOrders,
      cancelledOrders,
      totalRevenue,
      popularFood,
      ordersByMonth
    });
  } catch (error) {
    console.error("Error fetching restaurant dashboard data: ", error);
    return res.status(500).json({ error: "Internal Server Error", message: "Failed to load dashboard data" });
  }
};


module.exports = {
  createRestaurant,
  getRestaurant,
  updateRestaurant,
  deleteRestaurant,
  listRestaurants,
  getRestaurantDashboard
};
