const jwt = require('jsonwebtoken');
const User = require('../models/User');

/**
 * Protect routes by verifying the JWT token in Authorization header
 */
exports.protect = async (req, res, next) => {
  try {
    let token;

    // 1. Retrieve the token from authorization headers
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'You are not logged in. Please log in to get access.'
      });
    }

    // 2. Verify token validity and integrity
    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET || 'dev_resto_manager_secret_token_12345');
    } catch (err) {
      let message = 'Invalid authentication token. Please log in again.';
      if (err.name === 'TokenExpiredError') {
        message = 'Your session has expired. Please log in again.';
      }
      return res.status(401).json({
        success: false,
        message
      });
    }

    // 3. Confirm the user still exists in the DB (active, not soft-deleted)
    const user = await User.findById(decoded.id);
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'The account belonging to this session token no longer exists or has been deactivated.'
      });
    }

    // 4. Grant access and bind user metadata to request context
    req.user = user;
    next();
  } catch (error) {
    next(error);
  }
};

/**
 * Restrict access to designated roles
 * @param {...string} roles - Set of roles allowed to access this endpoint
 */
exports.restrictTo = (...roles) => {
  return (req, res, next) => {
    // req.user is populated by protect middleware
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'Access Denied: You do not have permission to perform this action.'
      });
    }
    next();
  };
};
