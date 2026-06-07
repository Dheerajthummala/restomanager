const db = require('../config/db');

class User {
  /**
   * Find an active user by email
   * @param {string} email 
   * @returns {Promise<Object|null>} User object or null
   */
  static async findByEmail(email) {
    const [rows] = await db.query(
      'SELECT id, name, email, password, phone, role, created_at, updated_at FROM users WHERE email = ? AND deleted_at IS NULL',
      [email]
    );
    return rows[0] || null;
  }

  /**
   * Find an active user by ID
   * @param {number} id 
   * @returns {Promise<Object|null>} User object or null
   */
  static async findById(id) {
    const [rows] = await db.query(
      'SELECT id, name, email, phone, role, created_at, updated_at FROM users WHERE id = ? AND deleted_at IS NULL',
      [id]
    );
    return rows[0] || null;
  }

  /**
   * Create a new user record
   * @param {Object} userData 
   * @returns {Promise<Object>} Created user details (excluding password)
   */
  static async create({ name, email, password, phone = null, role = 'customer' }) {
    const [result] = await db.query(
      'INSERT INTO users (name, email, password, phone, role) VALUES (?, ?, ?, ?, ?)',
      [name, email, password, phone, role]
    );
    return {
      id: result.insertId,
      name,
      email,
      phone,
      role
    };
  }
}

module.exports = User;
