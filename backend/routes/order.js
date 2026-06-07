const express = require('express');
const router = express.Router();
const orderController = require('../controllers/orderController');
const { validateCreateOrder, validateUpdateOrderStatus } = require('../middleware/validationMiddleware');
const { protect, restrictTo } = require('../middleware/authMiddleware');

// All order routes require authentication
router.use(protect);

// Routes
router.post('/', validateCreateOrder, orderController.createOrder);
router.get('/', orderController.getOrders);
router.get('/:id', orderController.getOrderDetails);

// Admin & Staff only routes to update order status
router.patch('/:id/status', restrictTo('admin', 'staff'), validateUpdateOrderStatus, orderController.updateOrderStatus);

module.exports = router;
