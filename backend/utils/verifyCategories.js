// Set test port to prevent conflicts
process.env.PORT = 5002;
process.env.NODE_ENV = 'development';

const http = require('http');

// 1. Intercept and mock database connection pool *before* loading other files
const db = require('../config/db');

const mockUsers = [];
const mockCategories = [];
let nextUserId = 1;
let nextCategoryId = 1;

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

  // 4. Find Category by Name
  if (normalizedSql.includes('FROM categories WHERE name = ?')) {
    const name = params[0].toLowerCase();
    const category = mockCategories.find(c => c.name.toLowerCase() === name && !c.deleted_at);
    return [category ? [category] : []];
  }

  // 5. Find Category by ID
  if (normalizedSql.includes('FROM categories WHERE id = ?')) {
    const id = Number(params[0]);
    const category = mockCategories.find(c => c.id === id && !c.deleted_at);
    return [category ? [category] : []];
  }

  // 6. Get All Active Categories
  if (normalizedSql.includes('FROM categories WHERE deleted_at IS NULL ORDER BY name ASC')) {
    const active = mockCategories
      .filter(c => !c.deleted_at)
      .sort((a, b) => a.name.localeCompare(b.name));
    return [active];
  }

  // 7. Create Category
  if (normalizedSql.includes('INSERT INTO categories')) {
    const [name, description, image_url] = params;
    const newCategory = {
      id: nextCategoryId++,
      name,
      description,
      image_url,
      created_at: new Date(),
      updated_at: new Date(),
      deleted_at: null
    };
    mockCategories.push(newCategory);
    return [{ insertId: newCategory.id }];
  }

  // 8. Update Category
  if (normalizedSql.startsWith('UPDATE categories SET')) {
    const id = Number(params[params.length - 1]);
    const idx = mockCategories.findIndex(c => c.id === id && !c.deleted_at);
    if (idx !== -1) {
      // Find which properties are being set
      const setClause = normalizedSql.split('SET')[1].split('WHERE')[0];
      const fieldNames = setClause.split(',').map(c => c.trim().split('=')[0].trim());
      
      fieldNames.forEach((field, index) => {
        mockCategories[idx][field] = params[index];
      });
      mockCategories[idx].updated_at = new Date();
      return [{ affectedRows: 1 }];
    }
    return [{ affectedRows: 0 }];
  }

  // 9. Soft Delete Category
  if (normalizedSql.includes('UPDATE categories SET deleted_at = CURRENT_TIMESTAMP')) {
    const id = Number(params[0]);
    const idx = mockCategories.findIndex(c => c.id === id && !c.deleted_at);
    if (idx !== -1) {
      mockCategories[idx].deleted_at = new Date();
      return [{ affectedRows: 1 }];
    }
    return [{ affectedRows: 0 }];
  }

  // 10. Check if there are active dishes referencing this category (mocked as 0 for test simplicity)
  if (normalizedSql.includes('FROM dishes WHERE category_id = ?')) {
    return [[{ count: 0 }]];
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
  console.log('Starting self-contained verification tests for Category Management APIs...\n');
  const uniqueId = Date.now();

  const adminEmail = `test_admin_${uniqueId}@restomanager.com`;
  const customerEmail = `test_customer_${uniqueId}@restomanager.com`;
  const password = 'password123';

  let adminToken = '';
  let customerToken = '';
  let testCategoryId = null;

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
    console.log('Test 3: Accessing categories without token (should fail)...');
    const noTokenRes = await runRequest('/categories', { method: 'GET' });
    if (noTokenRes.status === 401) {
      console.log('✓ Correctly blocked request without token (401).\n');
    } else {
      throw new Error(`Expected 401, got ${noTokenRes.status}: ${JSON.stringify(noTokenRes.body)}`);
    }

    // ----------------------------------------------------
    // TEST 4: Admin Authorization (Access with Customer Token)
    // ----------------------------------------------------
    console.log('Test 4: Accessing categories with customer token (should fail)...');
    const customerAccessRes = await runRequest('/categories', {
      method: 'GET',
      headers: { Authorization: `Bearer ${customerToken}` }
    });
    if (customerAccessRes.status === 403) {
      console.log('✓ Correctly blocked customer role (403).\n');
    } else {
      throw new Error(`Expected 403, got ${customerAccessRes.status}: ${JSON.stringify(customerAccessRes.body)}`);
    }

    // ----------------------------------------------------
    // TEST 5: Create Category (Valid Admin request)
    // ----------------------------------------------------
    console.log('Test 5: Creating a category with valid admin token...');
    const catName = `Sushi Specials ${uniqueId}`;
    const createRes = await runRequest('/categories', {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: {
        name: catName,
        description: 'Fresh sushi platter options',
        image_url: 'https://images.unsplash.com/photo-sushi'
      }
    });

    if (createRes.status === 201 && createRes.body.success) {
      testCategoryId = createRes.body.category.id;
      console.log(`✓ Category "${catName}" created. ID: ${testCategoryId}\n`);
    } else {
      throw new Error(`Expected 201, got ${createRes.status}: ${JSON.stringify(createRes.body)}`);
    }

    // ----------------------------------------------------
    // TEST 6: Validation (Empty Category Name)
    // ----------------------------------------------------
    console.log('Test 6: Creating a category with invalid input (empty name)...');
    const invalidRes = await runRequest('/categories', {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: {
        name: ' ',
        description: 'Invalid name test'
      }
    });
    if (invalidRes.status === 400) {
      console.log('✓ Correctly validation failed with 400 Bad Request.\n');
    } else {
      throw new Error(`Expected 400, got ${invalidRes.status}: ${JSON.stringify(invalidRes.body)}`);
    }

    // ----------------------------------------------------
    // TEST 7: Duplicate Category Name (Duplicate Name check)
    // ----------------------------------------------------
    console.log('Test 7: Creating a category with duplicate name...');
    const duplicateRes = await runRequest('/categories', {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: {
        name: catName,
        description: 'Another copy of same category'
      }
    });
    if (duplicateRes.status === 409) {
      console.log('✓ Correctly rejected duplicate name with 409 Conflict.\n');
    } else {
      throw new Error(`Expected 409, got ${duplicateRes.status}: ${JSON.stringify(duplicateRes.body)}`);
    }

    // ----------------------------------------------------
    // TEST 8: Get Categories (List active)
    // ----------------------------------------------------
    console.log('Test 8: Getting categories...');
    const getRes = await runRequest('/categories', {
      method: 'GET',
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    if (getRes.status === 200 && getRes.body.success) {
      const found = getRes.body.categories.find(c => c.id === testCategoryId);
      if (found) {
        console.log(`✓ Correctly found newly created category in the list. Total categories: ${getRes.body.count}\n`);
      } else {
        throw new Error('Created category not found in list!');
      }
    } else {
      throw new Error(`Expected 200, got ${getRes.status}: ${JSON.stringify(getRes.body)}`);
    }

    // ----------------------------------------------------
    // TEST 9: Update Category
    // ----------------------------------------------------
    console.log('Test 9: Updating category name and description...');
    const updatedCatName = `Premium Sushi Specials ${uniqueId}`;
    const updateRes = await runRequest(`/categories/${testCategoryId}`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: {
        name: updatedCatName,
        description: 'Updated description here'
      }
    });
    if (updateRes.status === 200 && updateRes.body.success) {
      if (updateRes.body.category.name === updatedCatName && updateRes.body.category.description === 'Updated description here') {
        console.log('✓ Category updated successfully.\n');
      } else {
        throw new Error(`Update returned incorrect fields: ${JSON.stringify(updateRes.body.category)}`);
      }
    } else {
      throw new Error(`Expected 200, got ${updateRes.status}: ${JSON.stringify(updateRes.body)}`);
    }

    // ----------------------------------------------------
    // TEST 10: Delete Category (Soft Delete check)
    // ----------------------------------------------------
    console.log('Test 10: Deleting category (soft delete)...');
    const deleteRes = await runRequest(`/categories/${testCategoryId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    if (deleteRes.status === 200 && deleteRes.body.success) {
      console.log('✓ Category deleted successfully.\n');
    } else {
      throw new Error(`Expected 200, got ${deleteRes.status}: ${JSON.stringify(deleteRes.body)}`);
    }

    // ----------------------------------------------------
    // TEST 11: Get Categories after Soft Delete
    // ----------------------------------------------------
    console.log('Test 11: Getting categories again to verify soft delete...');
    const getAfterDeleteRes = await runRequest('/categories', {
      method: 'GET',
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    if (getAfterDeleteRes.status === 200 && getAfterDeleteRes.body.success) {
      const found = getAfterDeleteRes.body.categories.find(c => c.id === testCategoryId);
      if (!found) {
        console.log('✓ Verified: Soft-deleted category is NOT returned in the list.\n');
      } else {
        throw new Error('Soft-deleted category is still returned in the categories list!');
      }
    } else {
      throw new Error(`Expected 200, got ${getAfterDeleteRes.status}: ${JSON.stringify(getAfterDeleteRes.body)}`);
    }

    console.log('==================================================');
    console.log('ALL TESTS PASSED SUCCESSFULLY! 🎉');
    console.log('==================================================');
    process.exit(0);

  } catch (err) {
    console.error('❌ Test failed with error:', err.message);
    process.exit(1);
  }
}

// Wait to allow server startup log messages to clear
setTimeout(runTests, 200);
