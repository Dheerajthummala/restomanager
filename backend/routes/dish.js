const express = require('express');
const router = express.Router();
const dishController = require('../controllers/dishController');
const { validateCreateDish, validateUpdateDish } = require('../middleware/validationMiddleware');
const { protect, restrictTo } = require('../middleware/authMiddleware');

// All Dish endpoints require authentication
router.use(protect);

// Route definitions
router.post('/', restrictTo('admin'), validateCreateDish, dishController.createDish);
router.get('/', dishController.getDishes);
router.put('/:id', restrictTo('admin'), validateUpdateDish, dishController.updateDish);
router.delete('/:id', restrictTo('admin'), dishController.deleteDish);

module.exports = router;
