const express = require('express');
const cors = require('cors');
require('dotenv').config();
const db = require('./config/db'); // Initialize DB pool

// Import Routes and Middlewares
const authRoutes = require('./routes/auth');
const categoryRoutes = require('./routes/category');
const dishRoutes = require('./routes/dish');
const bookingRoutes = require('./routes/booking');
const orderRoutes = require('./routes/order');
const errorHandler = require('./middleware/errorMiddleware');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Mount Routes
app.use('/api/auth', authRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/dishes', dishRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/orders', orderRoutes);

// Health Check Route
app.get('/api/health', async (req, res) => {
  try {
    // Quick query to test DB health
    await db.query('SELECT 1');
    res.status(200).json({
      status: 'UP',
      message: 'Server is running and database is reachable.',
      timestamp: new Date()
    });
  } catch (error) {
    res.status(500).json({
      status: 'DOWN',
      message: 'Server is running, but database is unreachable.',
      error: error.message,
      timestamp: new Date()
    });
  }
});

// Global Error Handler (must be registered last)
app.use(errorHandler);

// Start Server
app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT} in ${process.env.NODE_ENV || 'development'} mode.`);
});

