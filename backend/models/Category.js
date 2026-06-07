const db = require('../config/db');

class Category {
  /**
   * Find an active category by name
   * @param {string} name 
   * @returns {Promise<Object|null>} Category object or null
   */
  static async findByName(name) {
    const [rows] = await db.query(
      'SELECT id, name, description, image_url, created_at, updated_at FROM categories WHERE name = ? AND deleted_at IS NULL',
      [name]
    );
    return rows[0] || null;
  }

  /**
   * Find an active category by ID
   * @param {number} id 
   * @returns {Promise<Object|null>} Category object or null
   */
  static async findById(id) {
    const [rows] = await db.query(
      'SELECT id, name, description, image_url, created_at, updated_at FROM categories WHERE id = ? AND deleted_at IS NULL',
      [id]
    );
    return rows[0] || null;
  }

  /**
   * Get all active categories (ordered alphabetically)
   * @returns {Promise<Array>} List of categories
   */
  static async getAll() {
    const [rows] = await db.query(
      'SELECT id, name, description, image_url, created_at, updated_at FROM categories WHERE deleted_at IS NULL ORDER BY name ASC'
    );
    return rows;
  }

  /**
   * Create a new category
   * @param {Object} categoryData 
   * @returns {Promise<Object>} Created category
   */
  static async create({ name, description = null, image_url = null }) {
    const [result] = await db.query(
      'INSERT INTO categories (name, description, image_url) VALUES (?, ?, ?)',
      [name, description, image_url]
    );
    return {
      id: result.insertId,
      name,
      description,
      image_url
    };
  }

  /**
   * Update an existing category dynamically
   * @param {number} id 
   * @param {Object} updateData 
   * @returns {Promise<Object|null>} Updated category or null
   */
  static async update(id, { name, description, image_url }) {
    const fields = [];
    const values = [];

    if (name !== undefined) {
      fields.push('name = ?');
      values.push(name);
    }
    if (description !== undefined) {
      fields.push('description = ?');
      values.push(description);
    }
    if (image_url !== undefined) {
      fields.push('image_url = ?');
      values.push(image_url);
    }

    if (fields.length === 0) return null;

    values.push(id);

    await db.query(
      `UPDATE categories SET ${fields.join(', ')} WHERE id = ? AND deleted_at IS NULL`,
      values
    );

    return this.findById(id);
  }

  /**
   * Soft-delete a category by setting deleted_at to current timestamp
   * @param {number} id 
   * @returns {Promise<boolean>} True if deleted, false otherwise
   */
  static async delete(id) {
    const [result] = await db.query(
      'UPDATE categories SET deleted_at = CURRENT_TIMESTAMP WHERE id = ? AND deleted_at IS NULL',
      [id]
    );
    return result.affectedRows > 0;
  }

  /**
   * Check if there are active dishes referencing this category
   * @param {number} categoryId 
   * @returns {Promise<boolean>} True if dishes exist, false otherwise
   */
  static async hasActiveDishes(categoryId) {
    const [rows] = await db.query(
      'SELECT COUNT(*) as count FROM dishes WHERE category_id = ? AND deleted_at IS NULL',
      [categoryId]
    );
    return rows[0].count > 0;
  }
}

module.exports = Category;
