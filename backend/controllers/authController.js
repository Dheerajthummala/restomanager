const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

/**
 * Helper to generate JWT access tokens
 * @param {Object} user - User record object
 * @returns {string} Signed JWT Token
 */
const signToken = (user) => {
  return jwt.sign(
    { id: user.id, role: user.role },
    process.env.JWT_SECRET || 'dev_resto_manager_secret_token_12345',
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
};

/**
 * Register User controller
 */
exports.register = async (req, res, next) => {
  try {
    const { name, email, password, phone, role } = req.body;

    // 1. Check if an active account is already registered with this email
    const existingUser = await User.findByEmail(email);
    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: 'An active account with this email address is already registered.'
      });
    }

    // 2. Hash password securely
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // 3. Persist the new user record
    const newUser = await User.create({
      name,
      email,
      password: hashedPassword,
      phone,
      role
    });

    // 4. Issue session token
    const token = signToken(newUser);

    // 5. Send response
    res.status(201).json({
      success: true,
      message: 'Registration successful.',
      token,
      user: {
        id: newUser.id,
        name: newUser.name,
        email: newUser.email,
        phone: newUser.phone,
        role: newUser.role
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Login User controller
 */
exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    // 1. Find the active user
    const user = await User.findByEmail(email);
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Incorrect email or password.'
      });
    }

    // 2. Verify password match
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Incorrect email or password.'
      });
    }

    // 3. Issue session token
    const token = signToken(user);

    // 4. Send success response
    res.status(200).json({
      success: true,
      message: 'Login successful.',
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get current user profile controller
 */
exports.getProfile = async (req, res, next) => {
  try {
    // req.user has been hydrated by the protect middleware
    res.status(200).json({
      success: true,
      user: req.user
    });
  } catch (error) {
    next(error);
  }
};
