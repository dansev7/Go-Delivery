const express = require('express');
const { storeImages } = require('../utils/images');
const router = express.Router();
const categoryController = require('../controllers/categoryController');
const { authMiddleware } = require('../middlewares/authMiddleware');
const { adminOnly, checkRole } = require('../middlewares/roleMiddleware');

// All routes require authentication
router.use(authMiddleware);

// Category routes
router.get('/', checkRole(['admin', 'restaurant_manager', 'customer']), categoryController.getAllCategories);
router.post('/', adminOnly(), storeImages('image'), categoryController.createCategory);
router.put('/update/:id', adminOnly(), storeImages('image'), categoryController.updateCategory);
router.delete('/:id', adminOnly(), categoryController.deleteCategory);

module.exports = router;
