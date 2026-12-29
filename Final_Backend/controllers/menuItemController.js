// controllers/menuItemController.js
const menuItemQueries = require('../queries/menuItemQueries');
const { readOptions } = require('../services/options');
const { isAdmin, forbidden } = require('../utils/access');

// The dashboard sends availability_status, older callers availabilityStatus
const readAvailability = ({ availability_status, availabilityStatus }) => {
  const value = availability_status ?? availabilityStatus;
  if (value === undefined || value === null || value === '') return null;
  return value === true || value === 'true';
};

const invalidPrice = (price) =>
  price === '' || price === null || !Number.isFinite(Number(price)) || Number(price) <= 0 || Number(price) > 1000000;


// Create a new menu item
const createMenuItem = async (req, res) => {
  try {
    const { name, price, description, image, category } = req.body;
    const restaurantId = req.params.restaurantId;

    // Fetch manager_id for the given restaurantId
    const managerId = await menuItemQueries.getManagerIdByRestaurantId(restaurantId);

    // Check if the logged-in user is the manager
    if (managerId !== req.user.userId) {
      return res.status(403).json({ message: 'Unauthorized to create menu item for this restaurant' });
    }

    if (invalidPrice(price)) {
      return res.status(400).json({ message: 'Price must be greater than 0' });
    }

    const { options, error } = readOptions(req.body.options ?? []);
    if (error) return res.status(400).json({ message: error });

    const newMenuItem = await menuItemQueries.createMenuItem(
      name,
      price,
      restaurantId,
      description,
      image,
      category,
      readAvailability(req.body) ?? true,
      options
    );

    res.status(201).json(newMenuItem);
  } catch (error) {
    console.error('createMenuItem:', error.message);
    res.status(500).json({ message: 'Error creating menu item', error });
  }
};


// Get a menu item by ID
const getMenuItem = async (req, res) => {
  try {
    const menuItemId = req.params.id;
    const menuItem = await menuItemQueries.getMenuItemById(menuItemId);
    if (!menuItem) {
      return res.status(404).json({ message: 'Menu item not found' });
    }
    res.json(menuItem);
  } catch (error) {
    console.error('getMenuItem:', error.message);
    res.status(500).json({ message: 'Error fetching menu item', error });
  }
};

// Update menu item details
const updateMenuItem = async (req, res) => {
  try {
    const menuItemId = req.params.id;
    const updates = req.body;

    const menuItem = await menuItemQueries.getMenuItemById(menuItemId);
    if (!menuItem) {
      return res.status(404).json({ message: 'Menu item not found' });
    }
    const managerId = await menuItemQueries.getManagerIdByRestaurantId(menuItem.restaurant_id);
    if (!isAdmin(req.user) && managerId !== req.user.userId) {
      return forbidden(res, 'Unauthorized to update menu item for this restaurant');
    }
    if (invalidPrice(updates.price)) {
      return res.status(400).json({ message: 'Price must be greater than 0' });
    }

    // Left as they are when they are not sent
    const { options, error } = updates.options === undefined ? {} : readOptions(updates.options);
    if (error) return res.status(400).json({ message: error });

    const updatedMenuItem = await menuItemQueries.updateMenuItem(menuItemId, {
      ...updates,
      options,
      availabilityStatus: readAvailability(updates)
    });
    if (!updatedMenuItem) {
      return res.status(404).json({ message: 'Menu item not found' });
    }
    res.json(updatedMenuItem);
  } catch (error) {
    console.error('updateMenuItem:', error.message);
    res.status(500).json({ message: 'Error updating menu item', error });
  }
};

// Delete a menu item by ID
const deleteMenuItem = async (req, res) => {
  try {
    const menuItemId = req.params.id;

    // Get the restaurantId from the menu item
    const menuItem = await menuItemQueries.getMenuItemById(menuItemId);
    if (!menuItem) {
      return res.status(404).json({ message: 'Menu item not found' });
    }

    const restaurantId = menuItem.restaurant_id;

    // Fetch manager_id for the restaurantId
    const managerId = await menuItemQueries.getManagerIdByRestaurantId(restaurantId);

    // Check if the logged-in user is the manager
    if (managerId !== req.user.userId) {
      return res.status(403).json({ message: 'Unauthorized to delete menu item for this restaurant' });
    }

    const deletedMenuItem = await menuItemQueries.deleteMenuItem(menuItemId);
    res.json({ message: 'Menu item deleted successfully' });
  } catch (error) {
    console.error('deleteMenuItem:', error.message);
    res.status(500).json({ message: 'Error deleting menu item', error });
  }
};


// List menu items by restaurant ID
const listMenuItemsByRestaurant = async (req, res) => {
  try {
    const restaurantId = req.params.restaurantId;

    // Fetch manager_id for the restaurantId
    const managerId = await menuItemQueries.getManagerIdByRestaurantId(restaurantId);

    // Check if the logged-in user is the manager
    if (managerId !== req.user.userId) {
      return res.status(403).json({ message: 'Unauthorized to view menu items for this restaurant' });
    }

    const menuItems = await menuItemQueries.listMenuItemsByRestaurant(restaurantId);
    res.json(menuItems);
  } catch (error) {
    console.error('listMenuItemsByRestaurant:', error.message);
    res.status(500).json({ message: 'Error fetching menu items', error });
  }
};

// List menu items by restaurant ID
const listMenuItemsByRestaurantCustomer = async (req, res) => {
  try {
    const restaurantId = req.params.restaurantId; // Get restaurant ID from URL parameter
    const menuItems = await menuItemQueries.listMenuItemsByRestaurant(restaurantId, { onlyAvailable: true });
    res.json(menuItems);
  } catch (error) {
    console.error('listMenuItemsByRestaurantCustomer:', error.message);
    res.status(500).json({ message: 'Error fetching menu items', error });
  }
};


module.exports = {
  createMenuItem,
  getMenuItem,
  updateMenuItem,
  deleteMenuItem,
  listMenuItemsByRestaurant,
  listMenuItemsByRestaurantCustomer
};
