// Set test port to prevent conflicts
process.env.PORT = 5005;
process.env.NODE_ENV = 'development';

const http = require('http');

// 1. Intercept and mock database connection pool *before* loading other files
const db = require('../config/db');

const mockUsers = [];
const mockDishes = [];
const mockOrders = [];
const mockOrderItems = [];
let nextUserId = 1;
let nextOrderId = 1;
let nextOrderItemId = 1;

// Seed a mock dish for testing
mockDishes.push({
  id: 20,
  category_id: 10,
  category_name: 'Appetizers',
  name: 'Bruschetta',
  description: 'Toasted bread with tomatoes',
  price: 7.99,
  image_url: 'https://images.unsplash.com/bruschetta',
  is_available: 1,
  created_at: new Date(),
  updated_at: new Date(),
  deleted_at: null
});

// Override database connection pooling to bypass physical MySQL
db.getConnection = async () => {
  return {
    beginTransaction: async () => {},
    commit: async () => {},
    rollback: async () => {},
    query: async (sql, params) => db.query(sql, params),
    release: () => {}
  };
};

db.query = async (sql, params) => {
  const normalizedSql = sql.trim().replace(/\s+/g, ' ');

  // Health check query
  if (normalizedSql === 'SELECT 1') {
    return [[{ '1': 1 }]];
  }

  // 1. Find User by Email
  if (normalizedSql.includes('FROM users WHERE email = ?')) {
    const email = params[0].toLowerCase();
    const user = mockUsers.find(u => u.email.toLowerCase() === email && !u.deleted_at);
    return [user ? [user] : []];
  }

  // 2. Find User by ID
  if (normalizedSql.includes('FROM users WHERE id = ?')) {
    const id = Number(params[0]);
    const user = mockUsers.find(u => u.id === id && !u.deleted_at);
    return [user ? [user] : []];
  }

  // 3. Create User
  if (normalizedSql.includes('INSERT INTO users')) {
    const [name, email, password, phone, role] = params;
    const newUser = {
      id: nextUserId++,
      name,
      email: email.toLowerCase(),
      password,
      phone,
      role: role || 'customer',
      created_at: new Date(),
      updated_at: new Date(),
      deleted_at: null
    };
    mockUsers.push(newUser);
    return [{ insertId: newUser.id }];
  }

  // 4. Find Dish by ID (pricing resolve)
  if (normalizedSql.includes('FROM dishes d INNER JOIN categories c') || normalizedSql.includes('FROM dishes WHERE id = ?') || normalizedSql.includes('d.id = ?')) {
    const id = Number(params[0]);
    const dish = mockDishes.find(d => d.id === id && !d.deleted_at);
    return [dish ? [dish] : []];
  }

  // 5. Find Order by ID
  if (normalizedSql.includes('WHERE o.id = ?')) {
    const id = Number(params[0]);
    const order = mockOrders.find(o => o.id === id && !o.deleted_at);
    if (order) {
      const user = mockUsers.find(u => u.id === order.user_id);
      return [[{
        ...order,
        user_name: user ? user.name : 'Unknown',
        user_email: user ? user.email : 'Unknown'
      }]];
    }
    return [[]];
  }

  // 6. Get Associated Order Items for Order
  if (normalizedSql.includes('WHERE oi.order_id = ?')) {
    const orderId = Number(params[0]);
    const list = mockOrderItems.filter(oi => oi.order_id === orderId && !oi.deleted_at);
    const mapped = list.map(item => {
      const dish = mockDishes.find(d => d.id === item.dish_id);
      return {
        ...item,
        dish_name: dish ? dish.name : 'Unknown'
      };
    });
    return [mapped];
  }

  // 7. Get Orders by User ID
  if (normalizedSql.includes('FROM orders WHERE user_id = ?')) {
    const userId = Number(params[0]);
    const list = mockOrders.filter(o => o.user_id === userId && !o.deleted_at);
    return [list];
  }

  // 8. Get All Orders (Admin / Staff)
  if (normalizedSql.includes('FROM orders o INNER JOIN users u ON o.user_id = u.id WHERE o.deleted_at IS NULL')) {
    let list = mockOrders.filter(o => !o.deleted_at);
    
    if (normalizedSql.includes('AND o.status = ?')) {
      const status = params[0];
      list = list.filter(o => o.status === status);
    }

    const mappedList = list.map(order => {
      const user = mockUsers.find(u => u.id === order.user_id);
      return {
        ...order,
        user_name: user ? user.name : 'Unknown',
        user_email: user ? user.email : 'Unknown'
      };
    });
    return [mappedList];
  }

  // 9. Insert Order Record
  if (normalizedSql.includes('INSERT INTO orders')) {
    const [user_id, booking_id, order_type, total_amount, payment_method, delivery_address, notes] = params;
    const newOrder = {
      id: nextOrderId++,
      user_id: Number(user_id),
      booking_id: booking_id ? Number(booking_id) : null,
      order_type,
      status: 'pending',
      total_amount: Number(total_amount),
      payment_status: 'pending',
      payment_method,
      delivery_address,
      notes,
      created_at: new Date(),
      updated_at: new Date(),
      deleted_at: null
    };
    mockOrders.push(newOrder);
    return [{ insertId: newOrder.id }];
  }

  // 10. Insert Order Items Record
  if (normalizedSql.includes('INSERT INTO order_items')) {
    const [order_id, dish_id, quantity, unit_price, notes] = params;
    const newOrderItem = {
      id: nextOrderItemId++,
      order_id: Number(order_id),
      dish_id: Number(dish_id),
      quantity: Number(quantity),
      unit_price: Number(unit_price),
      notes,
      created_at: new Date(),
      updated_at: new Date(),
      deleted_at: null
    };
    mockOrderItems.push(newOrderItem);
    return [{ insertId: newOrderItem.id }];
  }

  // 11. Update Order Status
  if (normalizedSql.startsWith('UPDATE orders SET status = ?')) {
    const status = params[0];
    const id = Number(params[params.length - 1]);
    const idx = mockOrders.findIndex(o => o.id === id && !o.deleted_at);
    if (idx !== -1) {
      mockOrders[idx].status = status;
      if (status === 'delivered' && mockOrders[idx].payment_method === 'cash') {
        mockOrders[idx].payment_status = 'paid';
      }
      mockOrders[idx].updated_at = new Date();
      return [{ affectedRows: 1 }];
    }
    return [{ affectedRows: 0 }];
  }

  throw new Error(`Unhandled test mock query: "${normalizedSql}" with params ${JSON.stringify(params)}`);
};

// 2. Start Express app programmatically
require('../index');

const BASE_URL = `http://localhost:${process.env.PORT}/api`;

const runRequest = (path, options = {}) => {
  return new Promise((resolve, reject) => {
    const url = `${BASE_URL}${path}`;
    const headers = {
      'Content-Type': 'application/json',
      ...options.headers
    };

    const reqOptions = {
      method: options.method || 'GET',
      headers: headers
    };

    const req = http.request(url, reqOptions, (res) => {
      let data = '';
      res.on('data', (chunk) => {
        data += chunk;
      });
      res.on('end', () => {
        try {
          const parsed = JSON.parse(data);
          resolve({ status: res.statusCode, body: parsed });
        } catch (e) {
          resolve({ status: res.statusCode, body: data });
        }
      });
    });

    req.on('error', (err) => {
      reject(err);
    });

    if (options.body) {
      req.write(JSON.stringify(options.body));
    }
    req.end();
  });
};

async function runTests() {
  console.log('Starting self-contained verification tests for Food Ordering APIs...\n');
  
  const adminEmail = `test_admin_orders@restomanager.com`;
  const customerEmail = `test_customer_orders@restomanager.com`;
  const password = 'password123';

  let adminToken = '';
  let customerToken = '';
  let testOrderId = null;

  try {
    // ----------------------------------------------------
    // TEST 1: Register Test Admin
    // ----------------------------------------------------
    console.log('Test 1: Registering Test Admin...');
    const registerAdminRes = await runRequest('/auth/register', {
      method: 'POST',
      body: {
        name: 'Test Admin',
        email: adminEmail,
        password: password,
        role: 'admin'
      }
    });

    if (registerAdminRes.status !== 201 || !registerAdminRes.body.token) {
      throw new Error(`Failed to register admin: ${JSON.stringify(registerAdminRes.body)}`);
    }
    adminToken = registerAdminRes.body.token;
    console.log('✓ Test Admin registered successfully.\n');

    // ----------------------------------------------------
    // TEST 2: Register Test Customer
    // ----------------------------------------------------
    console.log('Test 2: Registering Test Customer...');
    const registerCustomerRes = await runRequest('/auth/register', {
      method: 'POST',
      body: {
        name: 'Test Customer',
        email: customerEmail,
        password: password,
        role: 'customer'
      }
    });

    if (registerCustomerRes.status !== 201 || !registerCustomerRes.body.token) {
      throw new Error(`Failed to register customer: ${JSON.stringify(registerCustomerRes.body)}`);
    }
    customerToken = registerCustomerRes.body.token;
    console.log('✓ Test Customer registered successfully.\n');

    // ----------------------------------------------------
    // TEST 3: Create Order (Customer)
    // ----------------------------------------------------
    console.log('Test 3: Creating a food order with customer token...');
    const createOrderRes = await runRequest('/orders', {
      method: 'POST',
      headers: { Authorization: `Bearer ${customerToken}` },
      body: {
        order_type: 'delivery',
        payment_method: 'cash',
        delivery_address: '123 Test Street, Suite 400',
        notes: 'Ring bell on arrival',
        items: [
          {
            dish_id: 20, // Seeded Bruschetta
            quantity: 3,
            notes: 'Extra crispy'
          }
        ]
      }
    });

    if (createOrderRes.status === 201 && createOrderRes.body.success) {
      const order = createOrderRes.body.order;
      testOrderId = order.id;
      // Calculated: 7.99 * 3 = 23.97
      if (Number(order.total_amount) === 23.97 && order.status === 'pending') {
        console.log(`✓ Order placed. ID: ${testOrderId}, Total: ${order.total_amount}, status is pending.\n`);
      } else {
        throw new Error(`Incorrect amount or status calculation: ${JSON.stringify(order)}`);
      }
    } else {
      throw new Error(`Expected 201, got ${createOrderRes.status}: ${JSON.stringify(createOrderRes.body)}`);
    }

    // ----------------------------------------------------
    // TEST 4: Validation (Missing Delivery Address for delivery type)
    // ----------------------------------------------------
    console.log('Test 4: Creating a delivery order with missing address (should fail)...');
    const missingAddrRes = await runRequest('/orders', {
      method: 'POST',
      headers: { Authorization: `Bearer ${customerToken}` },
      body: {
        order_type: 'delivery',
        items: [{ dish_id: 20, quantity: 1 }]
      }
    });
    if (missingAddrRes.status === 400) {
      console.log('✓ Correctly validation failed with 400 Bad Request.\n');
    } else {
      throw new Error(`Expected 400, got ${missingAddrRes.status}: ${JSON.stringify(missingAddrRes.body)}`);
    }

    // ----------------------------------------------------
    // TEST 5: Customer lists their own orders
    // ----------------------------------------------------
    console.log('Test 5: Getting orders list as customer (should only see their own)...');
    const customerListRes = await runRequest('/orders', {
      method: 'GET',
      headers: { Authorization: `Bearer ${customerToken}` }
    });
    if (customerListRes.status === 200 && customerListRes.body.success) {
      const allMine = customerListRes.body.orders.every(o => o.user_id === undefined || o.user_id === 2); // Customer ID is 2
      if (allMine && customerListRes.body.count === 1) {
        console.log('✓ Verified: Customer only sees their own order records.\n');
      } else {
        throw new Error(`Incorrect customer list: ${JSON.stringify(customerListRes.body)}`);
      }
    } else {
      throw new Error(`Expected 200, got ${customerListRes.status}: ${JSON.stringify(customerListRes.body)}`);
    }

    // ----------------------------------------------------
    // TEST 6: Get Single Order Details
    // ----------------------------------------------------
    console.log('Test 6: Fetching single order details (including items)...');
    const orderDetailsRes = await runRequest(`/orders/${testOrderId}`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${customerToken}` }
    });
    if (orderDetailsRes.status === 200 && orderDetailsRes.body.success) {
      const order = orderDetailsRes.body.order;
      if (order.items && order.items.length === 1 && order.items[0].dish_name === 'Bruschetta') {
        console.log(`✓ Order details loaded. Included item "${order.items[0].dish_name}" of quantity ${order.items[0].quantity}.\n`);
      } else {
        throw new Error(`Incorrect order details: ${JSON.stringify(order)}`);
      }
    } else {
      throw new Error(`Expected 200, got ${orderDetailsRes.status}: ${JSON.stringify(orderDetailsRes.body)}`);
    }

    // ----------------------------------------------------
    // TEST 7: Customer cannot update order status (403 check)
    // ----------------------------------------------------
    console.log('Test 7: Accessing status update endpoint as customer (should return 403)...');
    const unauthorizedStatusRes = await runRequest(`/orders/${testOrderId}/status`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${customerToken}` },
      body: {
        status: 'preparing'
      }
    });
    if (unauthorizedStatusRes.status === 403) {
      console.log('✓ Correctly blocked unauthorized role with 403 Forbidden.\n');
    } else {
      throw new Error(`Expected 403, got ${unauthorizedStatusRes.status}: ${JSON.stringify(unauthorizedStatusRes.body)}`);
    }

    // ----------------------------------------------------
    // TEST 8: Admin Updates Order Status (preparing -> ready)
    // ----------------------------------------------------
    console.log('Test 8: Updating order status to "preparing" and then "ready" as Admin...');
    const statusPrepRes = await runRequest(`/orders/${testOrderId}/status`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: { status: 'preparing' }
    });
    if (statusPrepRes.status === 200 && statusPrepRes.body.success && statusPrepRes.body.order.status === 'preparing') {
      const statusReadyRes = await runRequest(`/orders/${testOrderId}/status`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${adminToken}` },
        body: { status: 'ready' }
      });
      if (statusReadyRes.status === 200 && statusReadyRes.body.order.status === 'ready') {
        console.log('✓ Order status successfully transitioned: pending -> preparing -> ready.\n');
      } else {
        throw new Error(`Failed to transition to ready: ${JSON.stringify(statusReadyRes.body)}`);
      }
    } else {
      throw new Error(`Failed to transition to preparing: ${JSON.stringify(statusPrepRes.body)}`);
    }

    // ----------------------------------------------------
    // TEST 9: Admin Updates Order Status to Delivered (Cash order paid check)
    // ----------------------------------------------------
    console.log('Test 9: Transitioning status to "delivered" (verifies payment status becomes paid for cash orders)...');
    const statusDeliveredRes = await runRequest(`/orders/${testOrderId}/status`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: { status: 'delivered' }
    });
    if (statusDeliveredRes.status === 200 && statusDeliveredRes.body.success) {
      const order = statusDeliveredRes.body.order;
      if (order.status === 'delivered' && order.payment_status === 'paid') {
        console.log('✓ Order status set to "delivered". Payment status updated to "paid" automatically for Cash payment.\n');
      } else {
        throw new Error(`Delivered cash order payment check failed: ${JSON.stringify(order)}`);
      }
    } else {
      throw new Error(`Expected 200, got ${statusDeliveredRes.status}: ${JSON.stringify(statusDeliveredRes.body)}`);
    }

    console.log('==================================================');
    console.log('ALL ORDER TESTS PASSED SUCCESSFULLY! 🎉');
    console.log('==================================================');
    process.exit(0);

  } catch (err) {
    console.error('❌ Test failed with error:', err.message);
    process.exit(1);
  }
}

// Wait to allow server startup log messages to clear
setTimeout(runTests, 200);
