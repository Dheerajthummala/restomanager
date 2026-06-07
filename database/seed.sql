-- ============================================================================
-- Restaurant Booking and Food Ordering System - Sample Seed Data
-- ============================================================================

USE `restomanager`;

-- Disable foreign key checks to allow truncation/cleanup
SET FOREIGN_KEY_CHECKS = 0;
TRUNCATE TABLE `order_items`;
TRUNCATE TABLE `orders`;
TRUNCATE TABLE `bookings`;
TRUNCATE TABLE `dishes`;
TRUNCATE TABLE `categories`;
TRUNCATE TABLE `users`;
SET FOREIGN_KEY_CHECKS = 1;

-- ============================================================================
-- 1. Seeding: users
-- ============================================================================
INSERT INTO `users` (`id`, `name`, `email`, `password`, `phone`, `role`, `deleted_at`, `created_at`, `updated_at`) VALUES
-- Hashed passwords represent '$2b$10$hashedsecretfor...' for demo purposes
(1, 'Alice Admin', 'admin@restomanager.com', '$2b$10$8u49yJ84.9v2Z.NZa44rfe.3E.qU1rBfR/Bv69e5C5v8u8eFp/49G', '+15550100', 'admin', NULL, '2026-05-01 08:00:00', '2026-05-01 08:00:00'),
(2, 'Bob Staff', 'bob.staff@restomanager.com', '$2b$10$8u49yJ84.9v2Z.NZa44rfe.3E.qU1rBfR/Bv69e5C5v8u8eFp/49G', '+15550200', 'staff', NULL, '2026-05-01 09:00:00', '2026-05-01 09:00:00'),
(3, 'Charlie Customer', 'charlie@gmail.com', '$2b$10$8u49yJ84.9v2Z.NZa44rfe.3E.qU1rBfR/Bv69e5C5v8u8eFp/49G', '+15550300', 'customer', NULL, '2026-05-15 10:00:00', '2026-05-15 10:00:00'),
(4, 'Diana Customer', 'diana@outlook.com', '$2b$10$8u49yJ84.9v2Z.NZa44rfe.3E.qU1rBfR/Bv69e5C5v8u8eFp/49G', '+15550400', 'customer', NULL, '2026-05-18 11:30:00', '2026-05-18 11:30:00'),
-- Evan was registered, soft-deleted, and then registered again (testing unique active emails constraint)
(5, 'Evan Old Account', 'evan@yahoo.com', '$2b$10$8u49yJ84.9v2Z.NZa44rfe.3E.qU1rBfR/Bv69e5C5v8u8eFp/49G', '+15550500', 'customer', '2026-05-25 14:00:00', '2026-05-20 09:00:00', '2026-05-25 14:00:00'),
(6, 'Fiona Deleted', 'fiona@example.com', '$2b$10$8u49yJ84.9v2Z.NZa44rfe.3E.qU1rBfR/Bv69e5C5v8u8eFp/49G', '+15550600', 'customer', '2026-06-01 10:00:00', '2026-05-22 14:00:00', '2026-06-01 10:00:00'),
-- Active Evan account (same email as soft-deleted ID 5, which is allowed by virtual column uk_active_email!)
(7, 'Evan Active', 'evan@yahoo.com', '$2b$10$8u49yJ84.9v2Z.NZa44rfe.3E.qU1rBfR/Bv69e5C5v8u8eFp/49G', '+15550700', 'customer', NULL, '2026-05-26 09:00:00', '2026-05-26 09:00:00');


-- ============================================================================
-- 2. Seeding: categories
-- ============================================================================
INSERT INTO `categories` (`id`, `name`, `description`, `image_url`, `deleted_at`, `created_at`, `updated_at`) VALUES
(1, 'Appetizers', 'Starters and sharing plates to kick off your meal', 'https://images.unsplash.com/photo-1541532713592-79a0317b6b77', NULL, '2026-05-01 10:00:00', '2026-05-01 10:00:00'),
(2, 'Main Course', 'Hearty entrees, steaks, seafood, and pasta', 'https://images.unsplash.com/photo-1544025162-d76694265947', NULL, '2026-05-01 10:00:00', '2026-05-01 10:00:00'),
(3, 'Desserts', 'Sweet treats and dessert wines', 'https://images.unsplash.com/photo-1551024601-bec78aea704b', NULL, '2026-05-01 10:00:00', '2026-05-01 10:00:00'),
(4, 'Beverages', 'Refreshing non-alcoholic drinks and selected cocktails', 'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd', NULL, '2026-05-01 10:00:00', '2026-05-01 10:00:00'),
-- Soft-deleted category (allowing active categories to reuse name 'Seasonal Specials' if needed)
(5, 'Seasonal Specials', 'Limited time culinary innovations', 'https://images.unsplash.com/photo-1504674900247-0877df9cc836', '2026-06-01 00:00:00', '2026-05-01 10:00:00', '2026-06-01 00:00:00');


-- ============================================================================
-- 3. Seeding: dishes
-- ============================================================================
INSERT INTO `dishes` (`id`, `category_id`, `name`, `description`, `price`, `image_url`, `is_available`, `deleted_at`, `created_at`, `updated_at`) VALUES
-- Appetizers
(1, 1, 'Garlic Bread', 'Toasted artisan baguette with garlic butter and fresh parsley', 5.99, 'https://images.unsplash.com/photo-1573140247632-f8fd74997d5c', 1, NULL, '2026-05-02 11:00:00', '2026-05-02 11:00:00'),
(2, 1, 'Bruschetta', 'Grilled bread topped with diced tomatoes, garlic, olive oil, and basil', 7.49, 'https://images.unsplash.com/photo-1572656631137-7935297eff55', 1, NULL, '2026-05-02 11:00:00', '2026-05-02 11:00:00'),
(3, 1, 'Stuffed Mushrooms', 'Button mushrooms filled with herb-infused cream cheese and breadcrumbs', 8.99, 'https://images.unsplash.com/photo-1534422298391-e4f8c172dddb', 1, NULL, '2026-05-02 11:00:00', '2026-05-02 11:00:00'),

-- Mains
(4, 2, 'Grilled Salmon', 'Atlantic salmon fillet served with lemon-herb butter and asparagus', 24.99, 'https://images.unsplash.com/photo-1467003909585-2f8a72700288', 1, NULL, '2026-05-02 11:00:00', '2026-05-02 11:00:00'),
(5, 2, 'Ribeye Steak', '12oz flame-grilled USDA Choice ribeye steak with garlic mash', 29.99, 'https://images.unsplash.com/photo-1544025162-d76694265947', 1, NULL, '2026-05-02 11:00:00', '2026-05-02 11:00:00'),
(6, 2, 'Margherita Pizza', 'House tomato sauce, fresh mozzarella, fresh basil, and extra virgin olive oil', 14.99, 'https://images.unsplash.com/photo-1604382354936-07c5d9983bd3', 1, NULL, '2026-05-02 11:00:00', '2026-05-02 11:00:00'),
(7, 2, 'Chicken Alfredo', 'Fettuccine tossed in a rich, creamy parmesan cheese sauce with grilled chicken', 18.49, 'https://images.unsplash.com/photo-1645112411341-6c4fd023714a', 0, NULL, '2026-05-02 11:00:00', '2026-05-02 11:00:00'), -- Out of stock, active

-- Desserts
(8, 3, 'Tiramisu', 'Layered ladyfingers dipped in espresso and coffee liqueur, topped with mascarpone cream', 7.99, 'https://images.unsplash.com/photo-1571877227200-a0d98ea607e9', 1, NULL, '2026-05-02 11:00:00', '2026-05-02 11:00:00'),
(9, 3, 'Chocolate Lava Cake', 'Warm chocolate cake with a molten liquid center, served with vanilla bean ice cream', 8.49, 'https://images.unsplash.com/photo-1606313564200-e75d5e30476c', 1, NULL, '2026-05-02 11:00:00', '2026-05-02 11:00:00'),

-- Beverages
(10, 4, 'Fresh Lemonade', 'Freshly squeezed lemons with mint syrup over crushed ice', 3.99, 'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd', 1, NULL, '2026-05-02 11:00:00', '2026-05-02 11:00:00'),
(11, 4, 'Craft Beer', 'Local IPA, clean crisp finish with aromatic hops notes', 6.50, 'https://images.unsplash.com/photo-1608270586620-248524c67de9', 1, NULL, '2026-05-02 11:00:00', '2026-05-02 11:00:00'),

-- Soft Deleted Dish
(12, 2, 'Truffle Pasta', 'Creamy truffle sauce with wild mushrooms and hand-rolled tagliatelle', 22.00, 'https://images.unsplash.com/photo-1612874742237-6526221588e3', 1, '2026-06-02 11:00:00', '2026-05-02 11:00:00', '2026-06-02 11:00:00');


-- ============================================================================
-- 4. Seeding: bookings
-- ============================================================================
INSERT INTO `bookings` (`id`, `user_id`, `booking_date`, `booking_time`, `number_of_guests`, `table_number`, `status`, `special_requests`, `deleted_at`, `created_at`, `updated_at`) VALUES
-- Charlie (User 3) - Confirmed Dine-in Booking for tomorrow
(1, 3, '2026-06-08', '18:30:00', 2, 5, 'confirmed', 'Window seat if possible.', NULL, '2026-06-07 09:00:00', '2026-06-07 09:30:00'),
-- Diana (User 4) - Confirmed Dine-in Booking for tomorrow
(2, 4, '2026-06-08', '19:00:00', 4, 8, 'confirmed', 'Celebrating a birthday, needs candle on dessert.', NULL, '2026-06-07 10:00:00', '2026-06-07 10:15:00'),
-- Evan (User 7) - Pending booking for next week
(3, 7, '2026-06-15', '20:00:00', 2, NULL, 'pending', 'Wheelchair accessible table requested.', NULL, '2026-06-07 11:00:00', '2026-06-07 11:00:00'),
-- Charlie (User 3) - Past completed booking
(4, 3, '2026-06-01', '12:30:00', 3, 2, 'completed', NULL, NULL, '2026-05-30 15:00:00', '2026-06-01 14:00:00'),
-- Diana (User 4) - Cancelled & Soft Deleted booking
(5, 4, '2026-06-02', '13:00:00', 2, NULL, 'cancelled', 'No dairy products.', '2026-06-02 09:30:00', '2026-06-01 17:00:00', '2026-06-02 09:30:00');


-- ============================================================================
-- 5. Seeding: orders
-- ============================================================================
INSERT INTO `orders` (`id`, `user_id`, `booking_id`, `order_type`, `status`, `total_amount`, `payment_status`, `payment_method`, `delivery_address`, `notes`, `deleted_at`, `created_at`, `updated_at`) VALUES
-- Order 1: Completed dine-in order linked to booking ID 4 (Charlie)
-- Total amount: 2*5.99 (Garlic Bread) + 2*14.99 (Margherita Pizza) + 2*3.99 (Fresh Lemonade) = 49.94
(1, 3, 4, 'dine_in', 'delivered', 49.94, 'paid', 'card', NULL, 'Served at table 2.', NULL, '2026-06-01 12:45:00', '2026-06-01 13:45:00'),

-- Order 2: Active delivery order for Diana
-- Total amount: 1*24.99 (Grilled Salmon) + 2*8.49 (Chocolate Lava Cake) + 1*3.99 (Fresh Lemonade) = 45.96
(2, 4, NULL, 'delivery', 'ready', 45.96, 'paid', 'online', '123 Maple Street, Apt 4B, Springfield', 'Please leave at the door.', NULL, '2026-06-07 11:15:00', '2026-06-07 11:45:00'),

-- Order 3: Takeaway order for Evan (Active account ID 7), currently preparing
-- Total amount: 1*29.99 (Ribeye Steak) + 1*7.99 (Tiramisu) = 37.98
(3, 7, NULL, 'takeaway', 'preparing', 37.98, 'pending', NULL, NULL, 'Medium-rare steak, extra napkins.', NULL, '2026-06-07 11:30:00', '2026-06-07 11:30:00'),

-- Order 4: Cancelled & Soft Deleted Takeaway order for Charlie
-- Total amount: 1*7.49 (Bruschetta) + 1*6.50 (Craft Beer) = 13.99
(4, 3, NULL, 'takeaway', 'cancelled', 13.99, 'failed', NULL, NULL, NULL, '2026-06-05 15:00:00', '2026-06-05 14:30:00', '2026-06-05 15:00:00');


-- ============================================================================
-- 6. Seeding: order_items
-- ============================================================================
INSERT INTO `order_items` (`id`, `order_id`, `dish_id`, `quantity`, `unit_price`, `notes`, `deleted_at`, `created_at`, `updated_at`) VALUES
-- Items for Order 1 (Charlie)
(1, 1, 1, 2, 5.99, 'Extra butter', NULL, '2026-06-01 12:45:00', '2026-06-01 12:45:00'),
(2, 1, 6, 2, 14.99, NULL, NULL, '2026-06-01 12:45:00', '2026-06-01 12:45:00'),
(3, 1, 10, 2, 3.99, 'Less ice', NULL, '2026-06-01 12:45:00', '2026-06-01 12:45:00'),

-- Items for Order 2 (Diana)
(4, 2, 4, 1, 24.99, NULL, NULL, '2026-06-07 11:15:00', '2026-06-07 11:15:00'),
(5, 2, 9, 2, 8.49, 'Warm up before serving', NULL, '2026-06-07 11:15:00', '2026-06-07 11:15:00'),
(6, 2, 10, 1, 3.99, NULL, NULL, '2026-06-07 11:15:00', '2026-06-07 11:15:00'),

-- Items for Order 3 (Evan)
(7, 3, 5, 1, 29.99, 'Medium-rare', NULL, '2026-06-07 11:30:00', '2026-06-07 11:30:00'),
(8, 3, 8, 1, 7.99, NULL, NULL, '2026-06-07 11:30:00', '2026-06-07 11:30:00'),

-- Items for Order 4 (Charlie - Soft Deleted)
(9, 4, 2, 1, 7.49, NULL, '2026-06-05 15:00:00', '2026-06-05 14:30:00', '2026-06-05 15:00:00'),
(10, 4, 11, 1, 6.50, NULL, '2026-06-05 15:00:00', '2026-06-05 14:30:00', '2026-06-05 15:00:00');
