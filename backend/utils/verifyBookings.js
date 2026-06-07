// Set test port to prevent conflicts
process.env.PORT = 5004;
process.env.NODE_ENV = 'development';

const http = require('http');

// 1. Intercept and mock database connection pool *before* loading other files
const db = require('../config/db');

const mockUsers = [];
const mockBookings = [];
let nextUserId = 1;
let nextBookingId = 1;

// Override database connection pooling to bypass physical MySQL
db.getConnection = async () => {
  return {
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

  // 4. Find Booking by ID
  if (normalizedSql.includes('WHERE b.id = ?')) {
    const id = Number(params[0]);
    const booking = mockBookings.find(b => b.id === id && !b.deleted_at);
    if (booking) {
      const user = mockUsers.find(u => u.id === booking.user_id);
      return [[{
        ...booking,
        user_name: user ? user.name : 'Unknown',
        user_email: user ? user.email : 'Unknown',
        user_phone: user ? user.phone : 'Unknown'
      }]];
    }
    return [[]];
  }

  // 5. Get Bookings by User ID
  if (normalizedSql.includes('FROM bookings WHERE user_id = ?')) {
    const userId = Number(params[0]);
    const list = mockBookings.filter(b => b.user_id === userId && !b.deleted_at);
    return [list];
  }

  // 6. Get All Bookings (Admin / Staff)
  if (normalizedSql.includes('FROM bookings b INNER JOIN users u ON b.user_id = u.id WHERE b.deleted_at IS NULL')) {
    let list = mockBookings.filter(b => !b.deleted_at);
    
    // Apply filters
    if (normalizedSql.includes('AND b.booking_date = ?')) {
      const date = params[0];
      list = list.filter(b => b.booking_date === date);
    }
    if (normalizedSql.includes('AND b.status = ?')) {
      const paramIndex = normalizedSql.includes('AND b.booking_date = ?') ? 1 : 0;
      const status = params[paramIndex];
      list = list.filter(b => b.status === status);
    }

    const mappedList = list.map(booking => {
      const user = mockUsers.find(u => u.id === booking.user_id);
      return {
        ...booking,
        user_name: user ? user.name : 'Unknown',
        user_email: user ? user.email : 'Unknown',
        user_phone: user ? user.phone : 'Unknown'
      };
    });
    return [mappedList];
  }

  // 7. Insert Booking
  if (normalizedSql.includes('INSERT INTO bookings')) {
    const [user_id, booking_date, booking_time, number_of_guests, special_requests] = params;
    const newBooking = {
      id: nextBookingId++,
      user_id: Number(user_id),
      booking_date,
      booking_time,
      number_of_guests: Number(number_of_guests),
      table_number: null,
      status: 'pending',
      special_requests,
      created_at: new Date(),
      updated_at: new Date(),
      deleted_at: null
    };
    mockBookings.push(newBooking);
    return [{ insertId: newBooking.id }];
  }

  // 8. Update Booking Status / Table
  if (normalizedSql.startsWith('UPDATE bookings SET')) {
    const id = Number(params[params.length - 1]);
    const idx = mockBookings.findIndex(b => b.id === id && !b.deleted_at);
    if (idx !== -1) {
      const setClause = normalizedSql.split('SET')[1].split('WHERE')[0];
      const fieldNames = setClause.split(',').map(c => c.trim().split('=')[0].trim());
      
      fieldNames.forEach((field, index) => {
        mockBookings[idx][field] = params[index];
      });
      mockBookings[idx].updated_at = new Date();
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
  console.log('Starting self-contained verification tests for Booking Management APIs...\n');
  
  // Create mock dates for today and tomorrow
  const todayStr = new Date().toISOString().split('T')[0];
  
  const adminEmail = `test_admin_booking@restomanager.com`;
  const customerEmail = `test_customer_booking@restomanager.com`;
  const password = 'password123';

  let adminToken = '';
  let customerToken = '';
  let testBookingId = null;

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
    // TEST 3: Create Booking (Customer)
    // ----------------------------------------------------
    console.log('Test 3: Creating a booking with customer token...');
    const createBookingRes = await runRequest('/bookings', {
      method: 'POST',
      headers: { Authorization: `Bearer ${customerToken}` },
      body: {
        booking_date: todayStr,
        booking_time: '19:30',
        number_of_guests: 4,
        special_requests: 'Gluten-free diet instructions'
      }
    });

    if (createBookingRes.status === 201 && createBookingRes.body.success) {
      testBookingId = createBookingRes.body.booking.id;
      console.log(`✓ Booking created. ID: ${testBookingId}, status is pending.\n`);
    } else {
      throw new Error(`Expected 201, got ${createBookingRes.status}: ${JSON.stringify(createBookingRes.body)}`);
    }

    // ----------------------------------------------------
    // TEST 4: Date Validation (Past Date Check)
    // ----------------------------------------------------
    console.log('Test 4: Creating a booking with past date (should fail)...');
    const pastDateRes = await runRequest('/bookings', {
      method: 'POST',
      headers: { Authorization: `Bearer ${customerToken}` },
      body: {
        booking_date: '2020-01-01',
        booking_time: '19:30',
        number_of_guests: 2
      }
    });
    if (pastDateRes.status === 400) {
      console.log('✓ Correctly validation failed with 400 Bad Request.\n');
    } else {
      throw new Error(`Expected 400, got ${pastDateRes.status}: ${JSON.stringify(pastDateRes.body)}`);
    }

    // ----------------------------------------------------
    // TEST 5: Customer lists their own bookings
    // ----------------------------------------------------
    console.log('Test 5: Getting bookings list as customer (should only see their own)...');
    const customerListRes = await runRequest('/bookings', {
      method: 'GET',
      headers: { Authorization: `Bearer ${customerToken}` }
    });
    if (customerListRes.status === 200 && customerListRes.body.success) {
      const allMine = customerListRes.body.bookings.every(b => b.user_id === undefined || b.user_id === 2); // Customer ID is 2
      if (allMine && customerListRes.body.count === 1) {
        console.log('✓ Verified: Customer only sees their own booking records.\n');
      } else {
        throw new Error(`Incorrect customer list: ${JSON.stringify(customerListRes.body)}`);
      }
    } else {
      throw new Error(`Expected 200, got ${customerListRes.status}: ${JSON.stringify(customerListRes.body)}`);
    }

    // ----------------------------------------------------
    // TEST 6: Admin lists all bookings
    // ----------------------------------------------------
    console.log('Test 6: Getting all bookings list as admin...');
    const adminListRes = await runRequest('/bookings', {
      method: 'GET',
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    if (adminListRes.status === 200 && adminListRes.body.success) {
      const found = adminListRes.body.bookings.find(b => b.id === testBookingId);
      if (found && found.user_name === 'Test Customer') {
        console.log(`✓ Admin list retrieved successfully (lists user names). Total bookings: ${adminListRes.body.count}\n`);
      } else {
        throw new Error(`Admin list verification failed: ${JSON.stringify(adminListRes.body)}`);
      }
    } else {
      throw new Error(`Expected 200, got ${adminListRes.status}: ${JSON.stringify(adminListRes.body)}`);
    }

    // ----------------------------------------------------
    // TEST 7: Customer cannot approve bookings (403 check)
    // ----------------------------------------------------
    console.log('Test 7: Accessing status update endpoint as customer (should return 403)...');
    const unauthorizedStatusRes = await runRequest(`/bookings/${testBookingId}/status`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${customerToken}` },
      body: {
        status: 'confirmed',
        table_number: 5
      }
    });
    if (unauthorizedStatusRes.status === 403) {
      console.log('✓ Correctly blocked unauthorized role with 403 Forbidden.\n');
    } else {
      throw new Error(`Expected 403, got ${unauthorizedStatusRes.status}: ${JSON.stringify(unauthorizedStatusRes.body)}`);
    }

    // ----------------------------------------------------
    // TEST 8: Admin Approves Booking & Assigns Table
    // ----------------------------------------------------
    console.log('Test 8: Approving booking and assigning table number as Admin...');
    const approveRes = await runRequest(`/bookings/${testBookingId}/status`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: {
        status: 'confirmed',
        table_number: 8
      }
    });
    if (approveRes.status === 200 && approveRes.body.success) {
      const booking = approveRes.body.booking;
      if (booking.status === 'confirmed' && booking.table_number === 8) {
        console.log('✓ Booking approved and table 8 assigned successfully.\n');
      } else {
        throw new Error(`Incorrect approval response fields: ${JSON.stringify(booking)}`);
      }
    } else {
      throw new Error(`Expected 200, got ${approveRes.status}: ${JSON.stringify(approveRes.body)}`);
    }

    // ----------------------------------------------------
    // TEST 9: Admin Rejects / Cancels Booking
    // ----------------------------------------------------
    console.log('Test 9: Rejecting / Cancelling booking as Admin...');
    const rejectRes = await runRequest(`/bookings/${testBookingId}/status`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: {
        status: 'cancelled'
      }
    });
    if (rejectRes.status === 200 && rejectRes.body.success) {
      const booking = rejectRes.body.booking;
      if (booking.status === 'cancelled') {
        console.log('✓ Booking cancelled successfully.\n');
      } else {
        throw new Error(`Incorrect rejection response fields: ${JSON.stringify(booking)}`);
      }
    } else {
      throw new Error(`Expected 200, got ${rejectRes.status}: ${JSON.stringify(rejectRes.body)}`);
    }

    console.log('==================================================');
    console.log('ALL BOOKING TESTS PASSED SUCCESSFULLY! 🎉');
    console.log('==================================================');
    process.exit(0);

  } catch (err) {
    console.error('❌ Test failed with error:', err.message);
    process.exit(1);
  }
}

// Wait to allow server startup log messages to clear
setTimeout(runTests, 200);
