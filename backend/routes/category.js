const express = require('express');
const router = express.Router();
const categoryController = require('../controllers/categoryController');
const { validateCreateCategory, validateUpdateCategory } = require('../middleware/validationMiddleware');
const { protect, restrictTo } = require('../middleware/authMiddleware');

// All Category endpoints require authentication
router.use(protect);

// Route definitions
router.post('/', restrictTo('admin'), validateCreateCategory, categoryController.createCategory);
router.get('/', categoryController.getCategories);
router.put('/:id', restrictTo('admin'), validateUpdateCategory, categoryController.updateCategory);
router.delete('/:id', restrictTo('admin'), categoryController.deleteCategory);

module.exports = router;
