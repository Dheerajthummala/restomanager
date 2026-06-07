const Order = require('../models/Order');
const Dish = require('../models/Dish');

/**
 * Place a new food order (Customer)
 */
exports.createOrder = async (req, res, next) => {
  try {
    const { booking_id, order_type, payment_method, delivery_address, notes, items } = req.body;
    const user_id = req.user.id;

    let total_amount = 0;
    const hydratedItems = [];

    // 1. Resolve pricing and check existence for each item
    for (const item of items) {
      const dish = await Dish.findById(item.dish_id);
      if (!dish) {
        return res.status(404).json({
          success: false,
          message: `Dish with ID ${item.dish_id} not found or has been deleted.`
        });
      }

      if (!dish.is_available) {
        return res.status(400).json({
          success: false,
          message: `Dish "${dish.name}" is currently out of stock.`
        });
      }

      const unit_price = Number(dish.price);
      total_amount += unit_price * item.quantity;

      hydratedItems.push({
        dish_id: item.dish_id,
        quantity: item.quantity,
        unit_price,
        notes: item.notes || null
      });
    }

    // 2. Insert order and order items in a transaction
    const order = await Order.create({
      user_id,
      booking_id,
      order_type,
      total_amount,
      payment_method,
      delivery_address,
      notes,
      items: hydratedItems
    });

    res.status(201).json({
      success: true,
      message: 'Order placed successfully.',
      order
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get orders (Role-sensitive: Customer gets their own, Admin/Staff lists all)
 */
exports.getOrders = async (req, res, next) => {
  try {
    const user = req.user;

    let orders;
    if (user.role === 'admin' || user.role === 'staff') {
      const { status } = req.query;
      orders = await Order.getAll({ status });
    } else {
      orders = await Order.getByUserId(user.id);
    }

    res.status(200).json({
      success: true,
      count: orders.length,
      orders
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get details of a single order
 */
exports.getOrderDetails = async (req, res, next) => {
  try {
    const { id } = req.params;
    const user = req.user;

    const order = await Order.findById(id);
    if (!order) {
      return res.status(404).json({
        success: false,
        message: `Order with ID ${id} not found.`
      });
    }

    // Customer can only view their own orders
    if (user.role !== 'admin' && user.role !== 'staff' && order.user_id !== user.id) {
      return res.status(403).json({
        success: false,
        message: 'Access Denied: You do not have permission to view this order.'
      });
    }

    res.status(200).json({
      success: true,
      order
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Update order status (Admin/Staff only)
 */
exports.updateOrderStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    // 1. Verify that the order exists
    const order = await Order.findById(id);
    if (!order) {
      return res.status(404).json({
        success: false,
        message: `Order with ID ${id} not found.`
      });
    }

    // 2. Perform status transition
    const updatedOrder = await Order.updateStatus(id, status);

    res.status(200).json({
      success: true,
      message: `Order status updated to '${status}'.`,
      order: updatedOrder
    });
  } catch (error) {
    next(error);
  }
};
