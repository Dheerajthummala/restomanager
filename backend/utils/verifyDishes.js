// Set test port to prevent conflicts
process.env.PORT = 5003;
process.env.NODE_ENV = 'development';

const http = require('http');

// 1. Intercept and mock database connection pool *before* loading other files
const db = require('../config/db');

const mockUsers = [];
const mockCategories = [];
const mockDishes = [];
let nextUserId = 1;
let nextCategoryId = 1;
let nextDishId = 1;

// Seed a mock category for testing
mockCategories.push({
  id: 10,
  name: 'Appetizers',
  description: 'Starters to kick off your meal',
  image_url: 'https://images.unsplash.com/starters',
  created_at: new Date(),
  updated_at: new Date(),
  deleted_at: null
});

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

  // 4. Find Category by ID
  if (normalizedSql.includes('FROM categories WHERE id = ?')) {
    const id = Number(params[0]);
    const category = mockCategories.find(c => c.id === id && !c.deleted_at);
    return [category ? [category] : []];
  }

  // 5. Find Dish by Name and Category
  if (normalizedSql.includes('FROM dishes WHERE name = ? AND category_id = ? AND deleted_at IS NULL')) {
    const [name, categoryId] = params;
    const dish = mockDishes.find(d => d.name.toLowerCase() === name.toLowerCase() && d.category_id === Number(categoryId) && !d.deleted_at);
    return [dish ? [dish] : []];
  }

  // 6. Find Dish by ID
  if (normalizedSql.includes('WHERE d.id = ?')) {
    const id = Number(params[0]);
    const dish = mockDishes.find(d => d.id === id && !d.deleted_at);
    if (dish) {
      const category = mockCategories.find(c => c.id === dish.category_id);
      return [[{
        ...dish,
        category_name: category ? category.name : 'Unknown'
      }]];
    }
    return [[]];
  }

  // 7. Get All Active Dishes with Optional Filtering
  if (normalizedSql.includes('FROM dishes d INNER JOIN categories c ON d.category_id = c.id WHERE d.deleted_at IS NULL')) {
    let list = mockDishes.filter(d => !d.deleted_at);
    
    // Apply filters matching Dish.getAll implementation
    if (normalizedSql.includes('AND d.category_id = ?')) {
      const catId = Number(params[0]);
      list = list.filter(d => d.category_id === catId);
    }
    
    if (normalizedSql.includes('AND d.is_available = ?')) {
      // Find where is_available parameter is. It's the last if both category and is_available are filtered, or the first.
      const paramIndex = normalizedSql.includes('AND d.category_id = ?') ? 1 : 0;
      const isAvailableVal = Number(params[paramIndex]);
      list = list.filter(d => d.is_available === isAvailableVal);
    }

    // Map Category Names
    const mappedList = list.map(dish => {
      const category = mockCategories.find(c => c.id === dish.category_id);
      return {
        ...dish,
        category_name: category ? category.name : 'Unknown'
      };
    });

    return [mappedList];
  }

  // 8. Create Dish
  if (normalizedSql.includes('INSERT INTO dishes')) {
    const [category_id, name, description, price, image_url, is_available] = params;
    const newDish = {
      id: nextDishId++,
      category_id: Number(category_id),
      name,
      description,
      price: Number(price),
      image_url,
      is_available: Number(is_available),
      created_at: new Date(),
      updated_at: new Date(),
      deleted_at: null
    };
    mockDishes.push(newDish);
    return [{ insertId: newDish.id }];
  }

  // 9. Update Dish
  if (normalizedSql.startsWith('UPDATE dishes SET')) {
    const id = Number(params[params.length - 1]);
    const idx = mockDishes.findIndex(d => d.id === id && !d.deleted_at);
    if (idx !== -1) {
      const setClause = normalizedSql.split('SET')[1].split('WHERE')[0];
      const fieldNames = setClause.split(',').map(c => c.trim().split('=')[0].trim());
      
      fieldNames.forEach((field, index) => {
        mockDishes[idx][field] = params[index];
      });
      mockDishes[idx].updated_at = new Date();
      return [{ affectedRows: 1 }];
    }
    return [{ affectedRows: 0 }];
  }

  // 10. Soft Delete Dish
  if (normalizedSql.includes('UPDATE dishes SET deleted_at = CURRENT_TIMESTAMP')) {
    const id = Number(params[0]);
    const idx = mockDishes.findIndex(d => d.id === id && !d.deleted_at);
    if (idx !== -1) {
      mockDishes[idx].deleted_at = new Date();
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
  console.log('Starting self-contained verification tests for Dish Management APIs...\n');
  const uniqueId = Date.now();

  const adminEmail = `test_admin_${uniqueId}@restomanager.com`;
  const customerEmail = `test_customer_${uniqueId}@restomanager.com`;
  const password = 'password123';

  let adminToken = '';
  let customerToken = '';
  let testDishId = null;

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
    // TEST 3: JWT Protection (Access without Token)
    // ----------------------------------------------------
    console.log('Test 3: Accessing dishes without token (should fail)...');
    const noTokenRes = await runRequest('/dishes', { method: 'GET' });
    if (noTokenRes.status === 401) {
      console.log('✓ Correctly blocked request without token (401).\n');
    } else {
      throw new Error(`Expected 401, got ${noTokenRes.status}: ${JSON.stringify(noTokenRes.body)}`);
    }

    // ----------------------------------------------------
    // TEST 4: Admin Authorization (Access with Customer Token)
    // ----------------------------------------------------
    console.log('Test 4: Accessing dishes with customer token (should fail)...');
    const customerAccessRes = await runRequest('/dishes', {
      method: 'GET',
      headers: { Authorization: `Bearer ${customerToken}` }
    });
    if (customerAccessRes.status === 403) {
      console.log('✓ Correctly blocked customer role (403).\n');
    } else {
      throw new Error(`Expected 403, got ${customerAccessRes.status}: ${JSON.stringify(customerAccessRes.body)}`);
    }

    // ----------------------------------------------------
    // TEST 5: Create Dish (Valid Admin request)
    // ----------------------------------------------------
    console.log('Test 5: Creating a dish with valid admin token...');
    const dishName = `Garlic Fries ${uniqueId}`;
    const createRes = await runRequest('/dishes', {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: {
        category_id: 10, // Seeded 'Appetizers'
        name: dishName,
        description: 'Crispy fries with minced garlic and herbs',
        price: 6.99,
        image_url: 'https://images.unsplash.com/garlic-fries',
        is_available: true
      }
    });

    if (createRes.status === 201 && createRes.body.success) {
      testDishId = createRes.body.dish.id;
      console.log(`✓ Dish "${dishName}" created. ID: ${testDishId}\n`);
    } else {
      throw new Error(`Expected 201, got ${createRes.status}: ${JSON.stringify(createRes.body)}`);
    }

    // ----------------------------------------------------
    // TEST 6: Validation (Invalid Category ID & Negative Price)
    // ----------------------------------------------------
    console.log('Test 6: Creating a dish with invalid price (negative)...');
    const invalidRes = await runRequest('/dishes', {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: {
        category_id: 10,
        name: 'Invalid Dish',
        price: -5.00
      }
    });
    if (invalidRes.status === 400) {
      console.log('✓ Correctly validation failed with 400 Bad Request.\n');
    } else {
      throw new Error(`Expected 400, got ${invalidRes.status}: ${JSON.stringify(invalidRes.body)}`);
    }

    // ----------------------------------------------------
    // TEST 7: Non-existent Category ID (404 check)
    // ----------------------------------------------------
    console.log('Test 7: Creating a dish referencing a non-existent category ID...');
    const nonExistentCatRes = await runRequest('/dishes', {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: {
        category_id: 9999, // Doesn't exist
        name: 'No Category Dish',
        price: 9.99
      }
    });
    if (nonExistentCatRes.status === 404) {
      console.log('✓ Correctly returned 404 Category Not Found.\n');
    } else {
      throw new Error(`Expected 404, got ${nonExistentCatRes.status}: ${JSON.stringify(nonExistentCatRes.body)}`);
    }

    // ----------------------------------------------------
    // TEST 8: Duplicate Dish Name within Same Category (409 Conflict)
    // ----------------------------------------------------
    console.log('Test 8: Creating a dish with duplicate name in the same category...');
    const duplicateRes = await runRequest('/dishes', {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: {
        category_id: 10,
        name: dishName,
        price: 7.99
      }
    });
    if (duplicateRes.status === 409) {
      console.log('✓ Correctly rejected duplicate name with 409 Conflict.\n');
    } else {
      throw new Error(`Expected 409, got ${duplicateRes.status}: ${JSON.stringify(duplicateRes.body)}`);
    }

    // ----------------------------------------------------
    // TEST 9: List Dishes (and check fields)
    // ----------------------------------------------------
    console.log('Test 9: Getting list of dishes...');
    const getRes = await runRequest('/dishes', {
      method: 'GET',
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    if (getRes.status === 200 && getRes.body.success) {
      const found = getRes.body.dishes.find(d => d.id === testDishId);
      if (found && found.category_name === 'Appetizers') {
        console.log(`✓ Correctly found newly created dish with category_name "${found.category_name}". Total dishes: ${getRes.body.count}\n`);
      } else {
        throw new Error(`Created dish not found or properties missing! Found: ${JSON.stringify(found)}`);
      }
    } else {
      throw new Error(`Expected 200, got ${getRes.status}: ${JSON.stringify(getRes.body)}`);
    }

    // ----------------------------------------------------
    // TEST 10: Edit Dish (Update fields and check constraints)
    // ----------------------------------------------------
    console.log('Test 10: Updating dish name, price, and availability...');
    const updatedDishName = `Premium Garlic Fries ${uniqueId}`;
    const updateRes = await runRequest(`/dishes/${testDishId}`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: {
        name: updatedDishName,
        price: 8.49,
        is_available: false
      }
    });
    if (updateRes.status === 200 && updateRes.body.success) {
      const updated = updateRes.body.dish;
      if (updated.name === updatedDishName && Number(updated.price) === 8.49 && updated.is_available === 0) {
        console.log('✓ Dish updated successfully.\n');
      } else {
        throw new Error(`Update returned incorrect fields: ${JSON.stringify(updated)}`);
      }
    } else {
      throw new Error(`Expected 200, got ${updateRes.status}: ${JSON.stringify(updateRes.body)}`);
    }

    // ----------------------------------------------------
    // TEST 11: Delete Dish (Soft Delete check)
    // ----------------------------------------------------
    console.log('Test 11: Deleting dish (soft delete)...');
    const deleteRes = await runRequest(`/dishes/${testDishId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    if (deleteRes.status === 200 && deleteRes.body.success) {
      console.log('✓ Dish deleted successfully.\n');
    } else {
      throw new Error(`Expected 200, got ${deleteRes.status}: ${JSON.stringify(deleteRes.body)}`);
    }

    // ----------------------------------------------------
    // TEST 12: List Dishes after Soft Delete
    // ----------------------------------------------------
    console.log('Test 12: Listing dishes again to verify soft delete...');
    const getAfterDeleteRes = await runRequest('/dishes', {
      method: 'GET',
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    if (getAfterDeleteRes.status === 200 && getAfterDeleteRes.body.success) {
      const found = getAfterDeleteRes.body.dishes.find(d => d.id === testDishId);
      if (!found) {
        console.log('✓ Verified: Soft-deleted dish is NOT returned in the list.\n');
      } else {
        throw new Error('Soft-deleted dish is still returned in the list!');
      }
    } else {
      throw new Error(`Expected 200, got ${getAfterDeleteRes.status}: ${JSON.stringify(getAfterDeleteRes.body)}`);
    }

    console.log('==================================================');
    console.log('ALL DISH TESTS PASSED SUCCESSFULLY! 🎉');
    console.log('==================================================');
    process.exit(0);

  } catch (err) {
    console.error('❌ Test failed with error:', err.message);
    process.exit(1);
  }
}

// Wait to allow server startup log messages to clear
setTimeout(runTests, 200);
