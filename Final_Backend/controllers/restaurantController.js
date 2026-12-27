const restaurantQueries = require('../queries/restaurantQueries');

// Returns what is wrong with the details of a restaurant, or null. Only looks at what was sent.
const invalidDetails = ({ name, average_delivery_time: minutes, latitude, longitude }) => {
  const outside = (value, limit) => !Number.isFinite(value) || Math.abs(value) > limit;
  if (name !== undefined && !String(name ?? '').trim()) return 'The restaurant needs a name';
  if (![undefined, null, ''].includes(minutes) && !(Number.isInteger(Number(minutes)) && minutes >= 5 && minutes <= 180)) {
    return 'The delivery time must be between 5 and 180 minutes';
  }
  if ((latitude ?? null) === null && (longitude ?? null) === null) return null;
  return outside(latitude, 90) || outside(longitude, 180) ? 'The map position is not valid' : null;
};

const createRestaurant = async (req, res) => {
  try {
    const problem = invalidDetails({ ...req.body, name: req.body.name ?? '' });
    if (problem) return res.status(400).json({ message: problem });
    const { name, location, phone_number, image, logo, opening_hours, average_delivery_time, category } = req.body;
    const managerId = req.user.userId; // Manager ID from the authenticated user

    if (await restaurantQueries.getRestaurantByManager(managerId)) {
      return res.status(409).json({ message: 'You already have a restaurant' });
    }

    const newRestaurant = await restaurantQueries.createRestaurant(
      name,
      location,
      phone_number,
      image,
      logo,
      opening_hours,
      average_delivery_time,
      managerId,
      category,
      req.body.latitude,
      req.body.longitude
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
    const problem = invalidDetails(updates);
    if (problem) return res.status(400).json({ message: problem });
    if (updates.average_delivery_time === '') updates.average_delivery_time = null;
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

// Sales figures of the manager's own restaurant
const SALES_DAYS = [7, 30, 90];
const getSales = async (req, res) => {
  try {
    const days = Number(req.query.days ?? 30);
    if (!SALES_DAYS.includes(days)) return res.status(400).json({ message: `days must be one of ${SALES_DAYS.join(', ')}` });
    const restaurant = await restaurantQueries.getRestaurantByManager(req.user.userId);
    if (!restaurant) return res.status(404).json({ message: 'You have no restaurant yet' });
    res.json(await restaurantQueries.getSales(restaurant.restaurant_id, days));
  } catch (error) {
    console.error('getSales:', error.message);
    res.status(500).json({ message: 'Error fetching sales' });
  }
};

module.exports = {
  createRestaurant,
  getRestaurant,
  updateRestaurant,
  deleteRestaurant,
  listRestaurants,
  getRestaurantDashboard,
  getSales
};
