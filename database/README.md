# Database Documentation: restomanager

This directory contains the database design for the **Restaurant Booking and Food Ordering Application**. 
It includes the full MySQL DDL schema and a sample DML dataset for testing and local development.

---

## 1. Entity-Relationship Diagram (ERD)

```mermaid
erDiagram
    users {
        int id PK
        string name
        string email
        string password
        string phone
        enum role
        timestamp deleted_at
        timestamp created_at
        timestamp updated_at
        string active_email
    }
    categories {
        int id PK
        string name
        text description
        string image_url
        timestamp deleted_at
        timestamp created_at
        timestamp updated_at
        string active_name
    }
    dishes {
        int id PK
        int category_id FK
        string name
        text description
        decimal price
        string image_url
        tinyint is_available
        timestamp deleted_at
        timestamp created_at
        timestamp updated_at
        string active_name_category
    }
    bookings {
        int id PK
        int user_id FK
        date booking_date
        time booking_time
        int number_of_guests
        int table_number
        enum status
        text special_requests
        timestamp deleted_at
        timestamp created_at
        timestamp updated_at
    }
    orders {
        int id PK
        int user_id FK
        int booking_id FK
        enum order_type
        enum status
        decimal total_amount
        enum payment_status
        enum payment_method
        text delivery_address
        text notes
        timestamp deleted_at
        timestamp created_at
        timestamp updated_at
    }
    order_items {
        int id PK
        int order_id FK
        int dish_id FK
        int quantity
        decimal unit_price
        string notes
        timestamp deleted_at
        timestamp created_at
        timestamp updated_at
    }

    users ||--o{ bookings : "creates"
    users ||--o{ orders : "places"
    categories ||--o{ dishes : "contains"
    bookings ||--o| orders : "optional links to"
    orders ||--|{ order_items : "contains"
    dishes ||--o{ order_items : "ordered as"
```

---

## 2. Table Specifications

### 2.1. `users`
Tracks administrators, staff, and customer accounts.
*   **Primary Key**: `id` (INT Auto-Increment)
*   **Virtual Unique Key**: `uk_active_email` on virtual column `active_email` (defined as `CASE WHEN deleted_at IS NULL THEN email ELSE NULL END`).
    *   *Design Choice*: This allows soft-deleted users to vacate their email addresses so new active users can sign up using that email, while keeping unique email constraints active for all active accounts.
*   **Check Constraints**:
    *   `chk_user_email_format`: Ensures basic email validity (`email LIKE '%@%.%'`).
    *   `chk_user_name_not_empty`: Prevents blank names.

### 2.2. `categories`
Organizes menu items (e.g., Appetizers, Main Course, Desserts).
*   **Primary Key**: `id` (INT Auto-Increment)
*   **Virtual Unique Key**: `uk_active_category_name` on virtual column `active_name`.
*   **Check Constraints**:
    *   `chk_category_name_not_empty`: Prevents blank names.

### 2.3. `dishes`
Represents individual food and beverage items on the menu.
*   **Primary Key**: `id` (INT Auto-Increment)
*   **Foreign Key**: `category_id` references `categories(id)` with `ON DELETE RESTRICT` to prevent accidental deletion of categories containing dishes.
*   **Virtual Unique Key**: `uk_active_dish_name` on virtual column `active_name_category` (defined as `CONCAT(category_id, ':', name)` when active) to prevent duplicate active dishes within the same category.
*   **Check Constraints**:
    *   `chk_dish_price`: Ensures price is non-negative (`price >= 0.00`).
    *   `chk_dish_is_available`: Restricts availability boolean to `0` or `1`.

### 2.4. `bookings`
Stores table reservations.
*   **Primary Key**: `id` (INT Auto-Increment)
*   **Foreign Key**: `user_id` references `users(id)` with `ON DELETE CASCADE`.
*   **Check Constraints**:
    *   `chk_booking_guests`: Guarantees number of guests is at least `1`.
    *   `chk_booking_table`: Validates table number is greater than `0`.

### 2.5. `orders`
Stores order summaries (dine-in, takeaway, and delivery).
*   **Primary Key**: `id` (INT Auto-Increment)
*   **Foreign Key**:
    *   `user_id` references `users(id)` with `ON DELETE CASCADE`.
    *   `booking_id` references `bookings(id)` with `ON DELETE SET NULL`.
*   **Check Constraints**:
    *   `chk_order_total`: Validates total amount is non-negative.
    *   `chk_order_delivery_address`: Enforces that `delivery_address` is provided and non-empty *only* when `order_type` is `'delivery'`.

### 2.6. `order_items`
Detailed line items for each order, capturing pricing at order time.
*   **Primary Key**: `id` (INT Auto-Increment)
*   **Foreign Keys**:
    *   `order_id` references `orders(id)` with `ON DELETE CASCADE`.
    *   `dish_id` references `dishes(id)` with `ON DELETE RESTRICT` to protect sales audit trail history from accidental dish purging.
*   **Check Constraints**:
    *   `chk_item_quantity`: Restricts quantity to positive integers.
    *   `chk_item_price`: Restricts item price to non-negative numbers.

---

## 3. Database Indexes

To maintain performance as data grows, the following indexes are defined:

1.  `idx_users_role` on `users(role)`: Speeds up admin and staff filtering.
2.  `idx_dishes_menu_lookup` on `dishes(category_id, is_available, deleted_at)`: Optimizes menu listing queries that filter active and available items in a category.
3.  `idx_bookings_schedule` on `bookings(booking_date, booking_time, status)`: Speeds up table reservation checks and slot scheduling lookups.
4.  `idx_orders_dashboard` on `orders(status, created_at)`: Designed for the kitchen order dispatch screen which polls pending/preparing orders.
5.  `idx_orders_user_history` on `orders(user_id, deleted_at)`: Speeds up "My Orders" customer portal requests.
6.  `idx_bookings_user_history` on `bookings(user_id, deleted_at)`: Speeds up "My Bookings" customer portal requests.
7.  `idx_..._deleted_at` on all tables: Optimizes scans filtering out soft-deleted objects.

---

## 4. Setup Instructions

To load the schema and seeds into your local MySQL database, execute the following commands using the MySQL CLI client:

### Step 4.1: Log in and create schema
```bash
# Log in and create/import schema
mysql -u root -p < d:/restomanager/database/schema.sql
```

### Step 4.2: Import seed data
```bash
# Populate the database with test records
mysql -u root -p restomanager < d:/restomanager/database/seed.sql
```

---

## 5. Sample SQL Query Patterns

Here are common SQL queries matching the application's business requirements:

### Query 5.1: Fetching Active Menu (Excluding Soft Deleted & Unavailable Items)
```sql
SELECT 
    d.id AS dish_id,
    d.name AS dish_name,
    d.price,
    d.image_url,
    c.name AS category_name
FROM dishes d
INNER JOIN categories c ON d.category_id = c.id
WHERE d.deleted_at IS NULL
  AND c.deleted_at IS NULL
  AND d.is_available = 1
ORDER BY c.name, d.name;
```

### Query 5.2: Retrieving Active Customer Order History with Aggregated Item Counts
```sql
SELECT 
    o.id AS order_id,
    o.order_type,
    o.status AS order_status,
    o.total_amount,
    o.payment_status,
    COUNT(oi.id) AS total_items,
    SUM(oi.quantity) AS total_quantity,
    o.created_at
FROM orders o
LEFT JOIN order_items oi ON o.id = oi.order_id AND oi.deleted_at IS NULL
WHERE o.user_id = 3 -- Charlie Customer
  AND o.deleted_at IS NULL
GROUP BY o.id
ORDER BY o.created_at DESC;
```

### Query 5.3: Fetching Reservation Grid (Dine-in Availability Check)
```sql
SELECT 
    booking_time, 
    SUM(number_of_guests) AS occupied_seats,
    COUNT(id) AS total_bookings
FROM bookings
WHERE booking_date = '2026-06-08'
  AND status IN ('confirmed', 'pending')
  AND deleted_at IS NULL
GROUP BY booking_time;
```

### Query 5.4: Soft Deleting a User and Re-registering Same Email
To demonstrate our virtual unique constraint:
```sql
-- 1. Soft delete old customer (ID 3)
UPDATE users 
SET deleted_at = CURRENT_TIMESTAMP 
WHERE id = 3;

-- 2. Insert new user with the SAME email (permitted because active_email for ID 3 is now NULL)
INSERT INTO users (name, email, password, role) 
VALUES ('New Charlie', 'charlie@gmail.com', 'hashedpassword123', 'customer');

-- 3. Confirm both rows exist (one deleted, one active)
SELECT id, name, email, deleted_at, active_email 
FROM users 
WHERE email = 'charlie@gmail.com';
```
