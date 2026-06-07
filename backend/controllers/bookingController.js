const Booking = require('../models/Booking');

/**
 * Create a new table booking (Customer)
 */
exports.createBooking = async (req, res, next) => {
  try {
    const { booking_date, booking_time, number_of_guests, special_requests } = req.body;
    const user_id = req.user.id; // Hydrated from authMiddleware

    // Create the booking
    const booking = await Booking.create({
      user_id,
      booking_date,
      booking_time,
      number_of_guests,
      special_requests
    });

    res.status(201).json({
      success: true,
      message: 'Table booking request submitted successfully. It is currently pending approval.',
      booking
    });
  } catch (error) {
    next(error);
  }
};

/**
 * View bookings (Role-sensitive: Customer views their own, Admin/Staff views all)
 */
exports.getBookings = async (req, res, next) => {
  try {
    const user = req.user; // Hydrated from authMiddleware

    let bookings;
    if (user.role === 'admin' || user.role === 'staff') {
      // Admin / Staff can view all bookings (with optional status/date filters)
      const { date, status } = req.query;
      bookings = await Booking.getAll({ date, status });
    } else {
      // Customers can only view their own bookings
      bookings = await Booking.getByUserId(user.id);
    }

    res.status(200).json({
      success: true,
      count: bookings.length,
      bookings
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Update booking status (Approve / Reject) (Admin/Staff only)
 */
exports.updateBookingStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status, table_number } = req.body;

    // 1. Verify that the booking exists
    const booking = await Booking.findById(id);
    if (!booking) {
      return res.status(404).json({
        success: false,
        message: `Booking with ID ${id} not found.`
      });
    }

    // 2. Perform the update
    const updatedBooking = await Booking.updateStatus(id, { status, table_number });

    res.status(200).json({
      success: true,
      message: `Booking has been successfully ${status}.`,
      booking: updatedBooking
    });
  } catch (error) {
    next(error);
  }
};
