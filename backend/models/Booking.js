const db = require('../config/db');

class Booking {
  /**
   * Find an active booking by ID (including customer metadata)
   * @param {number} id 
   * @returns {Promise<Object|null>} Booking details or null
   */
  static async findById(id) {
    const [rows] = await db.query(
      `SELECT b.id, b.user_id, u.name as user_name, u.email as user_email, u.phone as user_phone, 
              b.booking_date, b.booking_time, b.number_of_guests, b.table_number, b.status, 
              b.special_requests, b.created_at, b.updated_at
       FROM bookings b
       INNER JOIN users u ON b.user_id = u.id
       WHERE b.id = ? AND b.deleted_at IS NULL AND u.deleted_at IS NULL`,
      [id]
    );
    return rows[0] || null;
  }

  /**
   * Get all active bookings for a specific customer
   * @param {number} userId 
   * @returns {Promise<Array>} List of user bookings
   */
  static async getByUserId(userId) {
    const [rows] = await db.query(
      `SELECT id, booking_date, booking_time, number_of_guests, table_number, status, 
              special_requests, created_at, updated_at
       FROM bookings
       WHERE user_id = ? AND deleted_at IS NULL
       ORDER BY booking_date DESC, booking_time DESC`,
      [userId]
    );
    return rows;
  }

  /**
   * Get all active bookings with optional filtering (For Admin / Staff)
   * @param {Object} filters 
   * @param {string} [filters.date] - YYYY-MM-DD
   * @param {string} [filters.status] - pending, confirmed, cancelled, completed
   * @returns {Promise<Array>} List of bookings
   */
  static async getAll(filters = {}) {
    let sql = `
      SELECT b.id, b.user_id, u.name as user_name, u.email as user_email, u.phone as user_phone, 
             b.booking_date, b.booking_time, b.number_of_guests, b.table_number, b.status, 
             b.special_requests, b.created_at, b.updated_at
      FROM bookings b
      INNER JOIN users u ON b.user_id = u.id
      WHERE b.deleted_at IS NULL AND u.deleted_at IS NULL
    `;
    const values = [];

    if (filters.date) {
      sql += ' AND b.booking_date = ?';
      values.push(filters.date);
    }

    if (filters.status) {
      sql += ' AND b.status = ?';
      values.push(filters.status);
    }

    sql += ' ORDER BY b.booking_date DESC, b.booking_time DESC';

    const [rows] = await db.query(sql, values);
    return rows;
  }

  /**
   * Insert a new booking record (default status is pending)
   * @param {Object} bookingData 
   * @returns {Promise<Object>} Created booking details
   */
  static async create({ user_id, booking_date, booking_time, number_of_guests, special_requests = null }) {
    const [result] = await db.query(
      `INSERT INTO bookings (user_id, booking_date, booking_time, number_of_guests, special_requests) 
       VALUES (?, ?, ?, ?, ?)`,
      [user_id, booking_date, booking_time, number_of_guests, special_requests]
    );
    return {
      id: result.insertId,
      user_id,
      booking_date,
      booking_time,
      number_of_guests,
      status: 'pending',
      special_requests
    };
  }

  /**
   * Update the status and/or table number of a booking
   * @param {number} id 
   * @param {Object} updateData 
   * @param {string} [updateData.status]
   * @param {number} [updateData.table_number]
   * @returns {Promise<Object|null>} Updated booking or null
   */
  static async updateStatus(id, { status, table_number }) {
    const fields = [];
    const values = [];

    if (status !== undefined) {
      fields.push('status = ?');
      values.push(status);
    }

    if (table_number !== undefined) {
      fields.push('table_number = ?');
      values.push(table_number);
    }

    if (fields.length === 0) return null;

    values.push(id);

    await db.query(
      `UPDATE bookings SET ${fields.join(', ')} WHERE id = ? AND deleted_at IS NULL`,
      values
    );

    return this.findById(id);
  }
}

module.exports = Booking;
