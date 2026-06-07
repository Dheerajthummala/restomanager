/**
 * Middleware for validating registration input
 */
exports.validateRegister = (req, res, next) => {
  const { name, email, password, phone, role } = req.body;
  const errors = [];

  // Name validation
  if (!name || typeof name !== 'string' || name.trim().length === 0) {
    errors.push({ field: 'name', message: 'Name is required and cannot be empty.' });
  }

  // Email validation (simple robust RFC-like regex matching standard requirements)
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!email || typeof email !== 'string' || !emailRegex.test(email)) {
    errors.push({ field: 'email', message: 'A valid email address is required.' });
  }

  // Password validation
  if (!password || typeof password !== 'string' || password.length < 6) {
    errors.push({ field: 'password', message: 'Password must be at least 6 characters long.' });
  }

  // Phone validation (optional)
  if (phone !== undefined && phone !== null && typeof phone !== 'string') {
    errors.push({ field: 'phone', message: 'Phone must be a valid string.' });
  }

  // Role validation (optional, enum constraint check)
  const validRoles = ['customer', 'admin', 'staff'];
  if (role && !validRoles.includes(role)) {
    errors.push({ field: 'role', message: 'Role must be one of: customer, admin, staff.' });
  }

  if (errors.length > 0) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors
    });
  }

  // Sanitize body values for downstream handlers
  req.body.name = name.trim();
  req.body.email = email.trim().toLowerCase();
  if (phone) req.body.phone = phone.trim();
  if (role) req.body.role = role.trim();

  next();
};

/**
 * Middleware for validating login input
 */
exports.validateLogin = (req, res, next) => {
  const { email, password } = req.body;
  const errors = [];

  // Email validation
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!email || typeof email !== 'string' || !emailRegex.test(email)) {
    errors.push({ field: 'email', message: 'A valid email address is required.' });
  }

  // Password validation
  if (!password || typeof password !== 'string' || password.trim().length === 0) {
    errors.push({ field: 'password', message: 'Password is required.' });
  }

  if (errors.length > 0) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors
    });
  }

  // Sanitize email
  req.body.email = email.trim().toLowerCase();

  next();
};

/**
 * Middleware for validating category creation input
 */
exports.validateCreateCategory = (req, res, next) => {
  const { name, description, image_url } = req.body;
  const errors = [];

  if (name === undefined) {
    errors.push({ field: 'name', message: 'Category name is required.' });
  } else if (typeof name !== 'string' || name.trim().length === 0) {
    errors.push({ field: 'name', message: 'Category name must be a non-empty string.' });
  } else if (name.length > 255) {
    errors.push({ field: 'name', message: 'Category name cannot exceed 255 characters.' });
  }

  if (description !== undefined && description !== null && typeof description !== 'string') {
    errors.push({ field: 'description', message: 'Description must be a string.' });
  }

  if (image_url !== undefined && image_url !== null) {
    if (typeof image_url !== 'string') {
      errors.push({ field: 'image_url', message: 'Image URL must be a string.' });
    } else if (image_url.length > 255) {
      errors.push({ field: 'image_url', message: 'Image URL cannot exceed 255 characters.' });
    }
  }

  if (errors.length > 0) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors
    });
  }

  // Sanitize
  req.body.name = name.trim();
  if (description !== undefined && description !== null) req.body.description = description.trim();
  if (image_url !== undefined && image_url !== null) req.body.image_url = image_url.trim();

  next();
};

/**
 * Middleware for validating category update input
 */
exports.validateUpdateCategory = (req, res, next) => {
  const { name, description, image_url } = req.body;
  const errors = [];

  if (name === undefined && description === undefined && image_url === undefined) {
    return res.status(400).json({
      success: false,
      message: 'At least one field (name, description, image_url) must be provided for update.'
    });
  }

  if (name !== undefined) {
    if (typeof name !== 'string' || name.trim().length === 0) {
      errors.push({ field: 'name', message: 'Category name must be a non-empty string.' });
    } else if (name.length > 255) {
      errors.push({ field: 'name', message: 'Category name cannot exceed 255 characters.' });
    }
  }

  if (description !== undefined && description !== null && typeof description !== 'string') {
    errors.push({ field: 'description', message: 'Description must be a string.' });
  }

  if (image_url !== undefined && image_url !== null) {
    if (typeof image_url !== 'string') {
      errors.push({ field: 'image_url', message: 'Image URL must be a string.' });
    } else if (image_url.length > 255) {
      errors.push({ field: 'image_url', message: 'Image URL cannot exceed 255 characters.' });
    }
  }

  if (errors.length > 0) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors
    });
  }

  // Sanitize
  if (name !== undefined) req.body.name = name.trim();
  if (description !== undefined && description !== null) req.body.description = description.trim();
  if (image_url !== undefined && image_url !== null) req.body.image_url = image_url.trim();

  next();
};

/**
 * Middleware for validating dish creation input
 */
exports.validateCreateDish = (req, res, next) => {
  const { category_id, name, description, price, image_url, is_available } = req.body;
  const errors = [];

  // category_id validation
  if (category_id === undefined || category_id === null) {
    errors.push({ field: 'category_id', message: 'Category ID is required.' });
  } else {
    const parsedId = Number(category_id);
    if (isNaN(parsedId) || !Number.isInteger(parsedId) || parsedId <= 0) {
      errors.push({ field: 'category_id', message: 'Category ID must be a positive integer.' });
    }
  }

  // name validation
  if (name === undefined) {
    errors.push({ field: 'name', message: 'Dish name is required.' });
  } else if (typeof name !== 'string' || name.trim().length === 0) {
    errors.push({ field: 'name', message: 'Dish name must be a non-empty string.' });
  } else if (name.length > 255) {
    errors.push({ field: 'name', message: 'Dish name cannot exceed 255 characters.' });
  }

  // price validation
  if (price === undefined || price === null) {
    errors.push({ field: 'price', message: 'Price is required.' });
  } else {
    const parsedPrice = Number(price);
    if (isNaN(parsedPrice) || parsedPrice < 0) {
      errors.push({ field: 'price', message: 'Price must be a non-negative number.' });
    }
  }

  // description validation
  if (description !== undefined && description !== null && typeof description !== 'string') {
    errors.push({ field: 'description', message: 'Description must be a string.' });
  }

  // image_url validation
  if (image_url !== undefined && image_url !== null) {
    if (typeof image_url !== 'string') {
      errors.push({ field: 'image_url', message: 'Image URL must be a string.' });
    } else if (image_url.length > 255) {
      errors.push({ field: 'image_url', message: 'Image URL cannot exceed 255 characters.' });
    }
  }

  // is_available validation
  if (is_available !== undefined && is_available !== null) {
    if (typeof is_available === 'boolean') {
      req.body.is_available = is_available ? 1 : 0;
    } else {
      const parsedAvailable = Number(is_available);
      if (isNaN(parsedAvailable) || (parsedAvailable !== 0 && parsedAvailable !== 1)) {
        errors.push({ field: 'is_available', message: 'Availability must be a boolean or 0 or 1.' });
      } else {
        req.body.is_available = parsedAvailable;
      }
    }
  } else {
    req.body.is_available = 1; // Default
  }

  if (errors.length > 0) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors
    });
  }

  // Sanitize
  req.body.category_id = Number(category_id);
  req.body.name = name.trim();
  req.body.price = Number(price);
  if (description !== undefined && description !== null) req.body.description = description.trim();
  if (image_url !== undefined && image_url !== null) req.body.image_url = image_url.trim();

  next();
};

/**
 * Middleware for validating dish update input
 */
exports.validateUpdateDish = (req, res, next) => {
  const { category_id, name, description, price, image_url, is_available } = req.body;
  const errors = [];

  if (category_id === undefined && name === undefined && description === undefined && price === undefined && image_url === undefined && is_available === undefined) {
    return res.status(400).json({
      success: false,
      message: 'At least one field (category_id, name, description, price, image_url, is_available) must be provided for update.'
    });
  }

  if (category_id !== undefined && category_id !== null) {
    const parsedId = Number(category_id);
    if (isNaN(parsedId) || !Number.isInteger(parsedId) || parsedId <= 0) {
      errors.push({ field: 'category_id', message: 'Category ID must be a positive integer.' });
    } else {
      req.body.category_id = parsedId;
    }
  }

  if (name !== undefined) {
    if (typeof name !== 'string' || name.trim().length === 0) {
      errors.push({ field: 'name', message: 'Dish name must be a non-empty string.' });
    } else if (name.length > 255) {
      errors.push({ field: 'name', message: 'Dish name cannot exceed 255 characters.' });
    }
  }

  if (price !== undefined && price !== null) {
    const parsedPrice = Number(price);
    if (isNaN(parsedPrice) || parsedPrice < 0) {
      errors.push({ field: 'price', message: 'Price must be a non-negative number.' });
    } else {
      req.body.price = parsedPrice;
    }
  }

  if (description !== undefined && description !== null && typeof description !== 'string') {
    errors.push({ field: 'description', message: 'Description must be a string.' });
  }

  if (image_url !== undefined && image_url !== null) {
    if (typeof image_url !== 'string') {
      errors.push({ field: 'image_url', message: 'Image URL must be a string.' });
    } else if (image_url.length > 255) {
      errors.push({ field: 'image_url', message: 'Image URL cannot exceed 255 characters.' });
    }
  }

  if (is_available !== undefined && is_available !== null) {
    if (typeof is_available === 'boolean') {
      req.body.is_available = is_available ? 1 : 0;
    } else {
      const parsedAvailable = Number(is_available);
      if (isNaN(parsedAvailable) || (parsedAvailable !== 0 && parsedAvailable !== 1)) {
        errors.push({ field: 'is_available', message: 'Availability must be a boolean or 0 or 1.' });
      } else {
        req.body.is_available = parsedAvailable;
      }
    }
  }

  if (errors.length > 0) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors
    });
  }

  // Sanitize
  if (name !== undefined) req.body.name = name.trim();
  if (description !== undefined && description !== null) req.body.description = description.trim();
  if (image_url !== undefined && image_url !== null) req.body.image_url = image_url.trim();

  next();
};

/**
 * Middleware for validating booking creation input
 */
exports.validateCreateBooking = (req, res, next) => {
  const { booking_date, booking_time, number_of_guests, special_requests } = req.body;
  const errors = [];

  // Time validation (HH:MM or HH:MM:SS)
  const timeRegex = /^([0-1]?[0-9]|2[0-3]):[0-5][0-9](:[0-5][0-9])?$/;
  let isTimeValid = true;
  if (!booking_time || typeof booking_time !== 'string' || !timeRegex.test(booking_time)) {
    errors.push({ field: 'booking_time', message: 'Booking time is required and must be in HH:MM or HH:MM:SS format.' });
    isTimeValid = false;
  }

  // Date validation (YYYY-MM-DD)
  const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
  if (!booking_date || typeof booking_date !== 'string' || !dateRegex.test(booking_date)) {
    errors.push({ field: 'booking_date', message: 'Booking date is required and must be in YYYY-MM-DD format.' });
  } else {
    const parsedDate = new Date(`${booking_date}T00:00:00`);
    if (isNaN(parsedDate.getTime())) {
      errors.push({ field: 'booking_date', message: 'Invalid booking date.' });
    } else {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      if (parsedDate < today) {
        errors.push({ field: 'booking_date', message: 'Booking date cannot be in the past.' });
      } else if (parsedDate.getTime() === today.getTime() && isTimeValid) {
        // Same-day check: compare time to ensure it is in the future
        const now = new Date();
        const [bHours, bMinutes] = booking_time.split(':').map(Number);
        const currentHours = now.getHours();
        const currentMinutes = now.getMinutes();
        
        if (bHours < currentHours || (bHours === currentHours && bMinutes <= currentMinutes)) {
          errors.push({ field: 'booking_time', message: 'Booking time must be in the future for today\'s reservation.' });
        }
      }
    }
  }

  // Guest count validation
  if (number_of_guests === undefined || number_of_guests === null) {
    errors.push({ field: 'number_of_guests', message: 'Number of guests is required.' });
  } else {
    const guests = Number(number_of_guests);
    if (isNaN(guests) || !Number.isInteger(guests) || guests <= 0) {
      errors.push({ field: 'number_of_guests', message: 'Number of guests must be a positive integer.' });
    }
  }

  // Special requests (notes) validation
  if (special_requests !== undefined && special_requests !== null && typeof special_requests !== 'string') {
    errors.push({ field: 'special_requests', message: 'Special requests must be a string.' });
  }

  if (errors.length > 0) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors
    });
  }

  // Sanitize
  req.body.booking_date = booking_date.trim();
  req.body.booking_time = booking_time.trim();
  req.body.number_of_guests = Number(number_of_guests);
  if (special_requests !== undefined && special_requests !== null) {
    req.body.special_requests = special_requests.trim();
  }

  next();
};

/**
 * Middleware for validating booking status updates
 */
exports.validateUpdateBookingStatus = (req, res, next) => {
  const { status, table_number } = req.body;
  const errors = [];

  const allowedStatuses = ['confirmed', 'cancelled'];
  if (!status || !allowedStatuses.includes(status)) {
    errors.push({ field: 'status', message: "Status is required and must be either 'confirmed' or 'cancelled'." });
  }

  if (table_number !== undefined && table_number !== null) {
    const tableNum = Number(table_number);
    if (isNaN(tableNum) || !Number.isInteger(tableNum) || tableNum <= 0) {
      errors.push({ field: 'table_number', message: 'Table number must be a positive integer.' });
    } else {
      req.body.table_number = tableNum;
    }
  }

  if (errors.length > 0) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors
    });
  }

  next();
};

/**
 * Middleware for validating order creation input
 */
exports.validateCreateOrder = (req, res, next) => {
  const { booking_id, order_type, payment_method, delivery_address, notes, items } = req.body;
  const errors = [];

  // booking_id validation (optional)
  if (booking_id !== undefined && booking_id !== null) {
    const parsedBookingId = Number(booking_id);
    if (isNaN(parsedBookingId) || !Number.isInteger(parsedBookingId) || parsedBookingId <= 0) {
      errors.push({ field: 'booking_id', message: 'Booking ID must be a positive integer.' });
    } else {
      req.body.booking_id = parsedBookingId;
    }
  }

  // order_type validation
  const validOrderTypes = ['dine_in', 'takeaway', 'delivery'];
  if (order_type !== undefined && !validOrderTypes.includes(order_type)) {
    errors.push({ field: 'order_type', message: 'Order type must be one of: dine_in, takeaway, delivery.' });
  }

  // payment_method validation
  const validPaymentMethods = ['cash', 'card', 'online'];
  if (payment_method !== undefined && !validPaymentMethods.includes(payment_method)) {
    errors.push({ field: 'payment_method', message: 'Payment method must be one of: cash, card, online.' });
  }

  // delivery_address validation (required if order_type is delivery)
  const resolvedOrderType = order_type || 'dine_in';
  if (resolvedOrderType === 'delivery') {
    if (!delivery_address || typeof delivery_address !== 'string' || delivery_address.trim().length === 0) {
      errors.push({ field: 'delivery_address', message: 'Delivery address is required when order type is delivery.' });
    }
  }

  // notes validation (optional)
  if (notes !== undefined && notes !== null && typeof notes !== 'string') {
    errors.push({ field: 'notes', message: 'Notes must be a string.' });
  }

  // items validation
  if (!items || !Array.isArray(items) || items.length === 0) {
    errors.push({ field: 'items', message: 'Items must be a non-empty array.' });
  } else {
    items.forEach((item, index) => {
      if (typeof item !== 'object' || item === null) {
        errors.push({ field: `items[${index}]`, message: 'Each item must be an object.' });
        return;
      }

      // dish_id validation
      if (item.dish_id === undefined || item.dish_id === null) {
        errors.push({ field: `items[${index}].dish_id`, message: 'Dish ID is required.' });
      } else {
        const dishId = Number(item.dish_id);
        if (isNaN(dishId) || !Number.isInteger(dishId) || dishId <= 0) {
          errors.push({ field: `items[${index}].dish_id`, message: 'Dish ID must be a positive integer.' });
        } else {
          item.dish_id = dishId;
        }
      }

      // quantity validation
      if (item.quantity === undefined || item.quantity === null) {
        errors.push({ field: `items[${index}].quantity`, message: 'Quantity is required.' });
      } else {
        const qty = Number(item.quantity);
        if (isNaN(qty) || !Number.isInteger(qty) || qty <= 0) {
          errors.push({ field: `items[${index}].quantity`, message: 'Quantity must be a positive integer.' });
        } else {
          item.quantity = qty;
        }
      }

      // item-level notes validation
      if (item.notes !== undefined && item.notes !== null && typeof item.notes !== 'string') {
        errors.push({ field: `items[${index}].notes`, message: 'Item notes must be a string.' });
      } else if (item.notes) {
        item.notes = item.notes.trim();
      }
    });
  }

  if (errors.length > 0) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors
    });
  }

  // Sanitize
  req.body.order_type = resolvedOrderType;
  req.body.payment_method = payment_method || 'cash';
  if (delivery_address) req.body.delivery_address = delivery_address.trim();
  if (notes) req.body.notes = notes.trim();

  next();
};

/**
 * Middleware for validating order status updates
 */
exports.validateUpdateOrderStatus = (req, res, next) => {
  const { status } = req.body;
  const errors = [];

  const allowedStatuses = ['pending', 'preparing', 'ready', 'delivered', 'cancelled'];
  if (!status || !allowedStatuses.includes(status)) {
    errors.push({ field: 'status', message: "Status is required and must be one of: 'pending', 'preparing', 'ready', 'delivered', 'cancelled'." });
  }

  if (errors.length > 0) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors
    });
  }

  next();
};




