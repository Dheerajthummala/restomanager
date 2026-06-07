const express = require('express');
const router = express.Router();
const bookingController = require('../controllers/bookingController');
const { validateCreateBooking, validateUpdateBookingStatus } = require('../middleware/validationMiddleware');
const { protect, restrictTo } = require('../middleware/authMiddleware');

// All booking routes require authentication
router.use(protect);

// Routes
router.post('/', validateCreateBooking, bookingController.createBooking);
router.get('/', bookingController.getBookings);

// Admin & Staff only routes to approve/reject bookings
router.patch('/:id/status', restrictTo('admin', 'staff'), validateUpdateBookingStatus, bookingController.updateBookingStatus);

module.exports = router;
