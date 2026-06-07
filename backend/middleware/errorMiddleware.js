/**
 * Global Express Error Handling Middleware
 */
const errorHandler = (err, req, res, next) => {
  // Log the complete error stack trace for server monitoring
  console.error('API Error Hooked:', err.stack || err);

  const isDev = process.env.NODE_ENV === 'development';

  // Handle MySQL duplicate key violation (specifically for unique active emails)
  if (err.code === 'ER_DUP_ENTRY' || err.errno === 1062) {
    let message = 'A record with duplicate details already exists.';
    if (
      err.message.includes('uk_active_email') ||
      err.message.includes('active_email') ||
      err.message.includes('users.email')
    ) {
      message = 'An active account with this email address is already registered.';
    }

    return res.status(409).json({
      success: false,
      message,
      error: isDev ? err.message : 'Conflict'
    });
  }

  // Handle invalid database foreign key reference constraints
  if (err.code === 'ER_NO_REFERENCED_ROW_2' || err.code === 'ER_ROW_IS_REFERENCED_2') {
    return res.status(400).json({
      success: false,
      message: 'Database relationship constraint violation occurred.',
      error: isDev ? err.message : 'Bad Request'
    });
  }

  // Extract status code and message
  const statusCode = err.statusCode || 500;
  const message = err.message || 'An unexpected internal server error occurred.';

  res.status(statusCode).json({
    success: false,
    message,
    ...(isDev && { stack: err.stack, details: err.message })
  });
};

module.exports = errorHandler;
