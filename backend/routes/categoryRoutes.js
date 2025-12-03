const express = require('express');
const router = express.Router();
const categoryController = require('../controllers/categoryController');
console.log('categoryController:', categoryController);
const { protect, admin } = require('../middleware/auth');

// Public route for all categories
router.get('/public', categoryController.getCategories);

// Create category (admin only)
router.post('/', protect, admin, categoryController.createCategory);
// Get all categories (admin only)
router.get('/', protect, admin, categoryController.getCategories);
// Update category (admin only)
router.put('/:id', protect, admin, categoryController.updateCategory);
// Delete category (admin only)
router.delete('/:id', protect, admin, categoryController.deleteCategory);

module.exports = router; 