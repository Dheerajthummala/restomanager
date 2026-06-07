const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { validateRegister, validateLogin } = require('../middleware/validationMiddleware');
const { protect, restrictTo } = require('../middleware/authMiddleware');

// Public endpoints
router.post('/register', validateRegister, authController.register);
router.post('/login', validateLogin, authController.login);

// Protected endpoints
router.get('/profile', protect, authController.getProfile);

// Test route to verify role-based restriction (Admin only)
router.get('/admin-only', protect, restrictTo('admin'), (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Access Granted: Welcome Admin!',
    admin: {
      id: req.user.id,
      name: req.user.name,
      email: req.user.email,
      role: req.user.role
    }
  });
});

module.exports = router;
