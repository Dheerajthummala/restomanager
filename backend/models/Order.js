const db = require('../config/db');

class Order {
  /**
   * Find an active order by ID along with its associated items and customer info
   * @param {number} id 
   * @returns {Promise<Object|null>} Order details with items or null
   */
  static async findById(id) {
    // 1. Fetch order details
    const [orders] = await db.query(
      `SELECT o.id, o.user_id, u.name as user_name, u.email as user_email, o.booking_id, 
              o.order_type, o.status, o.total_amount, o.payment_status, o.payment_method, 
              o.delivery_address, o.notes, o.created_at, o.updated_at
       FROM orders o
       INNER JOIN users u ON o.user_id = u.id
       WHERE o.id = ? AND o.deleted_at IS NULL AND u.deleted_at IS NULL`,
      [id]
    );

    const order = orders[0];
    if (!order) return null;

    // 2. Fetch associated items
    const [items] = await db.query(
      `SELECT oi.id, oi.dish_id, d.name as dish_name, oi.quantity, oi.unit_price, oi.notes
       FROM order_items oi
       INNER JOIN dishes d ON oi.dish_id = d.id
       WHERE oi.order_id = ? AND oi.deleted_at IS NULL AND d.deleted_at IS NULL`,
      [id]
    );

    order.items = items;
    return order;
  }

  /**
   * Helper to batch-bind order items to orders (prevents N+1 database queries)
   * @param {Array} orders - List of order records
   * @returns {Promise<Array>} Orders with items attached
   */
  static async bindItemsToOrders(orders) {
    if (!orders || orders.length === 0) return orders;

    const orderIds = orders.map(o => o.id);
    const placeholders = orderIds.map(() => '?').join(', ');

    const [items] = await db.query(
      `SELECT oi.order_id, oi.id, oi.dish_id, d.name as dish_name, oi.quantity, oi.unit_price, oi.notes
       FROM order_items oi
       INNER JOIN dishes d ON oi.dish_id = d.id
       WHERE oi.order_id IN (${placeholders}) AND oi.deleted_at IS NULL AND d.deleted_at IS NULL`,
      orderIds
    );

    const itemsByOrderId = {};
    for (const item of items) {
      const oid = item.order_id;
      if (!itemsByOrderId[oid]) {
        itemsByOrderId[oid] = [];
      }
      itemsByOrderId[oid].push(item);
    }

    for (const order of orders) {
      order.items = itemsByOrderId[order.id] || [];
    }

    return orders;
  }

  /**
   * Fetch all active orders for a customer (including items summary)
   * @param {number} userId 
   * @returns {Promise<Array>} List of customer orders
   */
  static async getByUserId(userId) {
    const [orders] = await db.query(
      `SELECT id, booking_id, order_type, status, total_amount, payment_status, 
              payment_method, delivery_address, notes, created_at, updated_at
       FROM orders
       WHERE user_id = ? AND deleted_at IS NULL
       ORDER BY created_at DESC`,
      [userId]
    );

    return this.bindItemsToOrders(orders);
  }

  /**
   * Fetch all active orders in system with optional status filters (Admins / Staff)
   * @param {Object} filters 
   * @param {string} [filters.status] - pending, preparing, ready, delivered, cancelled
   * @returns {Promise<Array>} List of all orders
   */
  static async getAll(filters = {}) {
    let sql = `
      SELECT o.id, o.user_id, u.name as user_name, u.email as user_email, o.booking_id, 
             o.order_type, o.status, o.total_amount, o.payment_status, o.payment_method, 
             o.delivery_address, o.notes, o.created_at, o.updated_at
      FROM orders o
      INNER JOIN users u ON o.user_id = u.id
      WHERE o.deleted_at IS NULL AND u.deleted_at IS NULL
    `;
    const values = [];

    if (filters.status) {
      sql += ' AND o.status = ?';
      values.push(filters.status);
    }

    sql += ' ORDER BY o.created_at DESC';

    const [orders] = await db.query(sql, values);

    return this.bindItemsToOrders(orders);
  }

  /**
   * Create a new order with items inside a SQL Transaction
   * @param {Object} orderData 
   * @returns {Promise<Object>} Created order details
   */
  static async create({ user_id, booking_id = null, order_type = 'dine_in', total_amount, payment_method = 'cash', delivery_address = null, notes = null, items }) {
    const connection = await db.getConnection();
    try {
      await connection.beginTransaction();

      // 1. Insert Order Record
      const [orderResult] = await connection.query(
        `INSERT INTO orders (user_id, booking_id, order_type, total_amount, payment_status, payment_method, delivery_address, notes) 
         VALUES (?, ?, ?, ?, 'pending', ?, ?, ?)`,
        [user_id, booking_id, order_type, total_amount, payment_method, delivery_address, notes]
      );
      const orderId = orderResult.insertId;

      // 2. Insert Order Items Record
      for (const item of items) {
        await connection.query(
          `INSERT INTO order_items (order_id, dish_id, quantity, unit_price, notes) 
           VALUES (?, ?, ?, ?, ?)`,
          [orderId, item.dish_id, item.quantity, item.unit_price, item.notes || null]
        );
      }

      await connection.commit();
      return {
        id: orderId,
        user_id,
        booking_id,
        order_type,
        status: 'pending',
        total_amount,
        payment_status: 'pending',
        payment_method,
        delivery_address,
        notes,
        items
      };
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }

  /**
   * Update order status
   * @param {number} id 
   * @param {string} status 
   * @returns {Promise<Object|null>} Updated order or null
   */
  static async updateStatus(id, status) {
    // If status is updated to delivered, optionally update payment_status to paid if payment method is cash
    let paymentClause = '';
    const values = [status, id];

    if (status === 'delivered') {
      // Dine-in or cash orders can be marked paid on delivery/completion
      paymentClause = ", payment_status = CASE WHEN payment_method = 'cash' THEN 'paid' ELSE payment_status END";
    }

    await db.query(
      `UPDATE orders SET status = ?${paymentClause} WHERE id = ? AND deleted_at IS NULL`,
      values
    );

    return this.findById(id);
  }
}

module.exports = Order;
