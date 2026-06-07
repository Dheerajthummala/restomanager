const db = require('../config/db');

class Dish {
  /**
   * Find an active dish by ID (including category name)
   * @param {number} id 
   * @returns {Promise<Object|null>} Dish object or null
   */
  static async findById(id) {
    const [rows] = await db.query(
      `SELECT d.id, d.category_id, c.name as category_name, d.name, d.description, d.price, d.image_url, d.is_available, d.created_at, d.updated_at 
       FROM dishes d
       INNER JOIN categories c ON d.category_id = c.id
       WHERE d.id = ? AND d.deleted_at IS NULL AND c.deleted_at IS NULL`,
      [id]
    );
    return rows[0] || null;
  }

  /**
   * Find an active dish by name and category (checks uniqueness inside category)
   * @param {string} name 
   * @param {number} categoryId 
   * @returns {Promise<Object|null>} Dish object or null
   */
  static async findByNameAndCategory(name, categoryId) {
    const [rows] = await db.query(
      'SELECT id, name, category_id FROM dishes WHERE name = ? AND category_id = ? AND deleted_at IS NULL',
      [name, categoryId]
    );
    return rows[0] || null;
  }

  /**
   * Get all active dishes with optional filtering
   * @param {Object} filters 
   * @param {number} [filters.categoryId] 
   * @param {number|boolean} [filters.isAvailable] 
   * @returns {Promise<Array>} List of dishes
   */
  static async getAll(filters = {}) {
    let sql = `
      SELECT d.id, d.category_id, c.name as category_name, d.name, d.description, d.price, d.image_url, d.is_available, d.created_at, d.updated_at 
      FROM dishes d
      INNER JOIN categories c ON d.category_id = c.id
      WHERE d.deleted_at IS NULL AND c.deleted_at IS NULL
    `;
    const values = [];

    if (filters.categoryId !== undefined && filters.categoryId !== null) {
      sql += ' AND d.category_id = ?';
      values.push(Number(filters.categoryId));
    }

    if (filters.isAvailable !== undefined && filters.isAvailable !== null) {
      sql += ' AND d.is_available = ?';
      const availableVal = (filters.isAvailable === 'true' || filters.isAvailable === true || filters.isAvailable === 1 || filters.isAvailable === '1') ? 1 : 0;
      values.push(availableVal);
    }

    sql += ' ORDER BY c.name ASC, d.name ASC';

    const [rows] = await db.query(sql, values);
    return rows;
  }

  /**
   * Create a new dish
   * @param {Object} dishData 
   * @returns {Promise<Object>} Created dish details
   */
  static async create({ category_id, name, description = null, price, image_url = null, is_available = 1 }) {
    const [result] = await db.query(
      'INSERT INTO dishes (category_id, name, description, price, image_url, is_available) VALUES (?, ?, ?, ?, ?, ?)',
      [category_id, name, description, price, image_url, is_available]
    );
    return {
      id: result.insertId,
      category_id,
      name,
      description,
      price,
      image_url,
      is_available
    };
  }

  /**
   * Update an existing dish dynamically
   * @param {number} id 
   * @param {Object} updateData 
   * @returns {Promise<Object|null>} Updated dish details or null
   */
  static async update(id, { category_id, name, description, price, image_url, is_available }) {
    const fields = [];
    const values = [];

    if (category_id !== undefined) {
      fields.push('category_id = ?');
      values.push(category_id);
    }
    if (name !== undefined) {
      fields.push('name = ?');
      values.push(name);
    }
    if (description !== undefined) {
      fields.push('description = ?');
      values.push(description);
    }
    if (price !== undefined) {
      fields.push('price = ?');
      values.push(price);
    }
    if (image_url !== undefined) {
      fields.push('image_url = ?');
      values.push(image_url);
    }
    if (is_available !== undefined) {
      fields.push('is_available = ?');
      values.push(is_available ? 1 : 0);
    }

    if (fields.length === 0) return null;

    values.push(id);

    await db.query(
      `UPDATE dishes SET ${fields.join(', ')} WHERE id = ? AND deleted_at IS NULL`,
      values
    );

    return this.findById(id);
  }

  /**
   * Soft-delete a dish by setting deleted_at to current timestamp
   * @param {number} id 
   * @returns {Promise<boolean>} True if deleted, false otherwise
   */
  static async delete(id) {
    const [result] = await db.query(
      'UPDATE dishes SET deleted_at = CURRENT_TIMESTAMP WHERE id = ? AND deleted_at IS NULL',
      [id]
    );
    return result.affectedRows > 0;
  }
}

module.exports = Dish;
