-- ============================================================================
-- Restaurant Booking and Food Ordering System - MySQL Database Schema
-- Database Name: restomanager
-- Character Set: utf8mb4
-- Collation: utf8mb4_unicode_ci
-- ============================================================================

CREATE DATABASE IF NOT EXISTS `restomanager`
  DEFAULT CHARACTER SET utf8mb4
  DEFAULT COLLATE utf8mb4_unicode_ci;

USE `restomanager`;

-- Disable foreign key checks temporarily to ensure clean table creation
SET FOREIGN_KEY_CHECKS = 0;

-- Drop tables in reverse order of dependency to avoid errors
DROP TABLE IF EXISTS `order_items`;
DROP TABLE IF EXISTS `orders`;
DROP TABLE IF EXISTS `bookings`;
DROP TABLE IF EXISTS `dishes`;
DROP TABLE IF EXISTS `categories`;
DROP TABLE IF EXISTS `users`;

-- Re-enable foreign key checks
SET FOREIGN_KEY_CHECKS = 1;

-- ============================================================================
-- 1. Table: users
-- ============================================================================
CREATE TABLE `users` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `name` VARCHAR(255) NOT NULL,
  `email` VARCHAR(255) NOT NULL,
  `password` VARCHAR(255) NOT NULL COMMENT 'Store hashed passwords only',
  `phone` VARCHAR(50) DEFAULT NULL,
  `role` ENUM('customer', 'admin', 'staff') NOT NULL DEFAULT 'customer',
  `deleted_at` TIMESTAMP NULL DEFAULT NULL COMMENT 'NULL means active, non-null is soft-deleted timestamp',
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  
  -- Virtual column to enforce email uniqueness only among active accounts.
  -- In MySQL, UNIQUE constraints allow multiple NULLs, so multiple soft-deleted records 
  -- can have the same email, but only one active record can.
  `active_email` VARCHAR(255) GENERATED ALWAYS AS (
    CASE WHEN `deleted_at` IS NULL THEN `email` ELSE NULL END
  ) VIRTUAL,
  
  -- Constraints
  CONSTRAINT `uk_active_email` UNIQUE (`active_email`),
  CONSTRAINT `chk_user_email_format` CHECK (`email` LIKE '%@%.%'),
  CONSTRAINT `chk_user_name_not_empty` CHECK (LENGTH(TRIM(`name`)) > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Indexes for users
CREATE INDEX `idx_users_role` ON `users` (`role`);
CREATE INDEX `idx_users_deleted_at` ON `users` (`deleted_at`);


-- ============================================================================
-- 2. Table: categories
-- ============================================================================
CREATE TABLE `categories` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `name` VARCHAR(255) NOT NULL,
  `description` TEXT DEFAULT NULL,
  `image_url` VARCHAR(255) DEFAULT NULL,
  `deleted_at` TIMESTAMP NULL DEFAULT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  
  -- Virtual column for soft-delete-aware category name uniqueness
  `active_name` VARCHAR(255) GENERATED ALWAYS AS (
    CASE WHEN `deleted_at` IS NULL THEN `name` ELSE NULL END
  ) VIRTUAL,
  
  -- Constraints
  CONSTRAINT `uk_active_category_name` UNIQUE (`active_name`),
  CONSTRAINT `chk_category_name_not_empty` CHECK (LENGTH(TRIM(`name`)) > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Indexes for categories
CREATE INDEX `idx_categories_deleted_at` ON `categories` (`deleted_at`);


-- ============================================================================
-- 3. Table: dishes
-- ============================================================================
CREATE TABLE `dishes` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `category_id` INT NOT NULL,
  `name` VARCHAR(255) NOT NULL,
  `description` TEXT DEFAULT NULL,
  `price` DECIMAL(10, 2) NOT NULL,
  `image_url` VARCHAR(255) DEFAULT NULL,
  `is_available` TINYINT(1) NOT NULL DEFAULT 1 COMMENT '1 = Available, 0 = Out of Stock',
  `deleted_at` TIMESTAMP NULL DEFAULT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  
  -- Virtual column for soft-delete-aware uniqueness of dish name within a category
  `active_name_category` VARCHAR(512) GENERATED ALWAYS AS (
    CASE WHEN `deleted_at` IS NULL THEN CONCAT(`category_id`, ':', `name`) ELSE NULL END
  ) VIRTUAL,
  
  -- Constraints
  CONSTRAINT `fk_dishes_category` FOREIGN KEY (`category_id`) REFERENCES `categories` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `uk_active_dish_name` UNIQUE (`active_name_category`),
  CONSTRAINT `chk_dish_price` CHECK (`price` >= 0.00),
  CONSTRAINT `chk_dish_is_available` CHECK (`is_available` IN (0, 1)),
  CONSTRAINT `chk_dish_name_not_empty` CHECK (LENGTH(TRIM(`name`)) > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Indexes for dishes
-- Composite index for listing active items in a category (highly frequent query)
CREATE INDEX `idx_dishes_menu_lookup` ON `dishes` (`category_id`, `is_available`, `deleted_at`);
CREATE INDEX `idx_dishes_deleted_at` ON `dishes` (`deleted_at`);


-- ============================================================================
-- 4. Table: bookings
-- ============================================================================
CREATE TABLE `bookings` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `user_id` INT NOT NULL,
  `booking_date` DATE NOT NULL,
  `booking_time` TIME NOT NULL,
  `number_of_guests` INT NOT NULL,
  `table_number` INT DEFAULT NULL COMMENT 'Assigned table; NULL means unassigned',
  `status` ENUM('pending', 'confirmed', 'cancelled', 'completed') NOT NULL DEFAULT 'pending',
  `special_requests` TEXT DEFAULT NULL,
  `deleted_at` TIMESTAMP NULL DEFAULT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  
  -- Constraints
  CONSTRAINT `fk_bookings_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `chk_booking_guests` CHECK (`number_of_guests` > 0),
  CONSTRAINT `chk_booking_table` CHECK (`table_number` IS NULL OR `table_number` > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Indexes for bookings
-- Composite index to check availability and retrieve bookings for a specific day/time
CREATE INDEX `idx_bookings_schedule` ON `bookings` (`booking_date`, `booking_time`, `status`);
CREATE INDEX `idx_bookings_user_history` ON `bookings` (`user_id`, `deleted_at`);
CREATE INDEX `idx_bookings_deleted_at` ON `bookings` (`deleted_at`);


-- ============================================================================
-- 5. Table: orders
-- ============================================================================
CREATE TABLE `orders` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `user_id` INT NOT NULL,
  `booking_id` INT DEFAULT NULL COMMENT 'Links order to a table booking if dine-in, else NULL',
  `order_type` ENUM('dine_in', 'takeaway', 'delivery') NOT NULL DEFAULT 'dine_in',
  `status` ENUM('pending', 'preparing', 'ready', 'delivered', 'cancelled') NOT NULL DEFAULT 'pending',
  `total_amount` DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  `payment_status` ENUM('pending', 'paid', 'failed', 'refunded') NOT NULL DEFAULT 'pending',
  `payment_method` ENUM('cash', 'card', 'online') DEFAULT NULL,
  `delivery_address` TEXT DEFAULT NULL COMMENT 'Required if order_type is delivery',
  `notes` TEXT DEFAULT NULL,
  `deleted_at` TIMESTAMP NULL DEFAULT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  
  -- Constraints
  CONSTRAINT `fk_orders_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_orders_booking` FOREIGN KEY (`booking_id`) REFERENCES `bookings` (`id`) ON DELETE SET NULL,
  CONSTRAINT `chk_order_total` CHECK (`total_amount` >= 0.00),
  CONSTRAINT `chk_order_delivery_address` CHECK (
    (`order_type` = 'delivery' AND `delivery_address` IS NOT NULL AND LENGTH(TRIM(`delivery_address`)) > 0) OR
    (`order_type` <> 'delivery')
  )
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Indexes for orders
-- Composite index for managing real-time orders in kitchen dashboard
CREATE INDEX `idx_orders_dashboard` ON `orders` (`status`, `created_at`);
CREATE INDEX `idx_orders_user_history` ON `orders` (`user_id`, `deleted_at`);
CREATE INDEX `idx_orders_booking` ON `orders` (`booking_id`);
CREATE INDEX `idx_orders_deleted_at` ON `orders` (`deleted_at`);


-- ============================================================================
-- 6. Table: order_items
-- ============================================================================
CREATE TABLE `order_items` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `order_id` INT NOT NULL,
  `dish_id` INT NOT NULL,
  `quantity` INT NOT NULL,
  `unit_price` DECIMAL(10, 2) NOT NULL COMMENT 'Captured price at the time of order',
  `notes` VARCHAR(255) DEFAULT NULL COMMENT 'Special requests (e.g. extra cheese, no onions)',
  `deleted_at` TIMESTAMP NULL DEFAULT NULL COMMENT 'Matches order soft-delete context if needed',
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  
  -- Constraints
  -- ON DELETE RESTRICT on dish_id prevents deleting a dish that has historical orders
  CONSTRAINT `fk_order_items_order` FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_order_items_dish` FOREIGN KEY (`dish_id`) REFERENCES `dishes` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `chk_item_quantity` CHECK (`quantity` > 0),
  CONSTRAINT `chk_item_price` CHECK (`unit_price` >= 0.00)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Indexes for order_items
CREATE INDEX `idx_order_items_order` ON `order_items` (`order_id`);
CREATE INDEX `idx_order_items_dish` ON `order_items` (`dish_id`);
CREATE INDEX `idx_order_items_deleted_at` ON `order_items` (`deleted_at`);
