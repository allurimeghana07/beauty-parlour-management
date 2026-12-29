-- =====================================================================
-- Lumière Atelier — Beauty Parlour Appointment Management System
-- Complete MySQL Database Schema (MySQL 8.0+ / 9.x)
-- =====================================================================

CREATE DATABASE IF NOT EXISTS `beauty_parlour_db`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `beauty_parlour_db`;

-- Drop tables in reverse dependency order for clean re-initialization
SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS `notifications`;
DROP TABLE IF EXISTS `reviews`;
DROP TABLE IF EXISTS `payments`;
DROP TABLE IF EXISTS `appointments`;
DROP TABLE IF EXISTS `availability`;
DROP TABLE IF EXISTS `time_slots`;
DROP TABLE IF EXISTS `services`;
DROP TABLE IF EXISTS `service_categories`;
DROP TABLE IF EXISTS `offers`;
DROP TABLE IF EXISTS `beauticians`;
DROP TABLE IF EXISTS `customers`;
DROP TABLE IF EXISTS `salon_settings`;
DROP TABLE IF EXISTS `users`;
SET FOREIGN_KEY_CHECKS = 1;

-- ---------------------------------------------------------------------
-- 1. users (authentication & role-based access)
-- ---------------------------------------------------------------------
CREATE TABLE `users` (
    `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
    `email` VARCHAR(191) NOT NULL,
    `password_hash` VARCHAR(255) NOT NULL,
    `full_name` VARCHAR(150) NOT NULL,
    `phone` VARCHAR(30) NULL,
    `role` ENUM('customer', 'beautician', 'admin') NOT NULL DEFAULT 'customer',
    `is_active` TINYINT(1) NOT NULL DEFAULT 1,
    `avatar_url` VARCHAR(500) NULL,
    `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    UNIQUE KEY `uq_users_email` (`email`),
    KEY `idx_users_role` (`role`),
    KEY `idx_users_active` (`is_active`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 2. customers (extended customer profile)
-- ---------------------------------------------------------------------
CREATE TABLE `customers` (
    `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
    `user_id` INT UNSIGNED NOT NULL,
    `date_of_birth` DATE NULL,
    `gender` ENUM('female', 'male', 'other', 'prefer_not_to_say') NOT NULL DEFAULT 'female',
    `address` VARCHAR(500) NULL,
    `skin_type` VARCHAR(80) NULL,
    `hair_type` VARCHAR(80) NULL,
    `preferences` TEXT NULL,
    `loyalty_points` INT UNSIGNED NOT NULL DEFAULT 0,
    `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    UNIQUE KEY `uq_customers_user` (`user_id`),
    CONSTRAINT `fk_customers_user` FOREIGN KEY (`user_id`)
        REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 3. beauticians (specialists & stylists)
-- ---------------------------------------------------------------------
CREATE TABLE `beauticians` (
    `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
    `user_id` INT UNSIGNED NOT NULL,
    `specialty` VARCHAR(200) NOT NULL,
    `bio` TEXT NULL,
    `experience_years` INT UNSIGNED NOT NULL DEFAULT 1,
    `rating` DECIMAL(3,2) NOT NULL DEFAULT 5.00,
    `total_reviews` INT UNSIGNED NOT NULL DEFAULT 0,
    `avatar_url` VARCHAR(500) NULL,
    `is_available` TINYINT(1) NOT NULL DEFAULT 1,
    `commission_rate` DECIMAL(5,2) NOT NULL DEFAULT 25.00,
    `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    UNIQUE KEY `uq_beauticians_user` (`user_id`),
    KEY `idx_beauticians_available` (`is_available`),
    CONSTRAINT `fk_beauticians_user` FOREIGN KEY (`user_id`)
        REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 4. service_categories
-- ---------------------------------------------------------------------
CREATE TABLE `service_categories` (
    `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
    `name` VARCHAR(100) NOT NULL,
    `slug` VARCHAR(120) NOT NULL,
    `description` VARCHAR(500) NULL,
    `image_url` VARCHAR(500) NULL,
    `display_order` INT NOT NULL DEFAULT 0,
    `is_active` TINYINT(1) NOT NULL DEFAULT 1,
    `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    UNIQUE KEY `uq_service_categories_name` (`name`),
    UNIQUE KEY `uq_service_categories_slug` (`slug`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 5. services
-- ---------------------------------------------------------------------
CREATE TABLE `services` (
    `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
    `category_id` INT UNSIGNED NOT NULL,
    `name` VARCHAR(150) NOT NULL,
    `slug` VARCHAR(170) NOT NULL,
    `short_description` VARCHAR(300) NULL,
    `description` TEXT NOT NULL,
    `price` DECIMAL(10,2) NOT NULL,
    `duration_minutes` INT UNSIGNED NOT NULL DEFAULT 60,
    `image_url` VARCHAR(500) NULL,
    `benefits` TEXT NULL,
    `is_available` TINYINT(1) NOT NULL DEFAULT 1,
    `is_featured` TINYINT(1) NOT NULL DEFAULT 0,
    `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    UNIQUE KEY `uq_services_slug` (`slug`),
    KEY `idx_services_category` (`category_id`),
    KEY `idx_services_available` (`is_available`),
    KEY `idx_services_featured` (`is_featured`),
    CONSTRAINT `fk_services_category` FOREIGN KEY (`category_id`)
        REFERENCES `service_categories` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 6. time_slots (master appointment start times)
-- ---------------------------------------------------------------------
CREATE TABLE `time_slots` (
    `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
    `slot_label` VARCHAR(30) NOT NULL,
    `start_time` TIME NOT NULL,
    `end_time` TIME NOT NULL,
    `is_active` TINYINT(1) NOT NULL DEFAULT 1,
    `display_order` INT NOT NULL DEFAULT 0,
    `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    UNIQUE KEY `uq_time_slots_start` (`start_time`),
    KEY `idx_time_slots_active` (`is_active`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 7. availability (weekly schedule & date-specific overrides per beautician)
-- ---------------------------------------------------------------------
CREATE TABLE `availability` (
    `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
    `beautician_id` INT UNSIGNED NOT NULL,
    `day_of_week` TINYINT UNSIGNED NULL COMMENT '0=Monday .. 6=Sunday (NULL for date override)',
    `specific_date` DATE NULL COMMENT 'Optional specific date override/leave',
    `start_time` TIME NOT NULL DEFAULT '09:00:00',
    `end_time` TIME NOT NULL DEFAULT '20:00:00',
    `is_working` TINYINT(1) NOT NULL DEFAULT 1,
    `notes` VARCHAR(255) NULL,
    `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    KEY `idx_availability_beautician` (`beautician_id`),
    KEY `idx_availability_day` (`day_of_week`),
    KEY `idx_availability_date` (`specific_date`),
    CONSTRAINT `fk_availability_beautician` FOREIGN KEY (`beautician_id`)
        REFERENCES `beauticians` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 8. offers (promotional codes & discounts)
-- ---------------------------------------------------------------------
CREATE TABLE `offers` (
    `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
    `code` VARCHAR(50) NOT NULL,
    `title` VARCHAR(150) NOT NULL,
    `description` TEXT NULL,
    `discount_type` ENUM('percentage', 'fixed') NOT NULL DEFAULT 'percentage',
    `discount_value` DECIMAL(10,2) NOT NULL,
    `min_order_amount` DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    `max_discount_amount` DECIMAL(10,2) NULL,
    `valid_from` DATE NOT NULL,
    `valid_until` DATE NOT NULL,
    `usage_limit` INT UNSIGNED NULL,
    `used_count` INT UNSIGNED NOT NULL DEFAULT 0,
    `image_url` VARCHAR(500) NULL,
    `is_active` TINYINT(1) NOT NULL DEFAULT 1,
    `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    UNIQUE KEY `uq_offers_code` (`code`),
    KEY `idx_offers_active_dates` (`is_active`, `valid_from`, `valid_until`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 9. appointments
-- ---------------------------------------------------------------------
CREATE TABLE `appointments` (
    `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
    `booking_code` VARCHAR(32) NOT NULL,
    `customer_id` INT UNSIGNED NOT NULL,
    `beautician_id` INT UNSIGNED NOT NULL,
    `service_id` INT UNSIGNED NOT NULL,
    `time_slot_id` INT UNSIGNED NOT NULL,
    `offer_id` INT UNSIGNED NULL,
    `appointment_date` DATE NOT NULL,
    `start_time` TIME NOT NULL,
    `end_time` TIME NOT NULL,
    `status` ENUM('pending', 'confirmed', 'in_progress', 'completed', 'cancelled') NOT NULL DEFAULT 'pending',
    `base_price` DECIMAL(10,2) NOT NULL,
    `discount_amount` DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    `total_price` DECIMAL(10,2) NOT NULL,
    `notes` TEXT NULL,
    `beautician_notes` TEXT NULL,
    `cancellation_reason` VARCHAR(500) NULL,
    `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    UNIQUE KEY `uq_appointments_booking_code` (`booking_code`),
    KEY `idx_appointments_customer` (`customer_id`),
    KEY `idx_appointments_beautician_date` (`beautician_id`, `appointment_date`, `start_time`),
    KEY `idx_appointments_service` (`service_id`),
    KEY `idx_appointments_date_status` (`appointment_date`, `status`),
    KEY `idx_appointments_slot` (`time_slot_id`),
    KEY `idx_appointments_offer` (`offer_id`),
    CONSTRAINT `fk_appointments_customer` FOREIGN KEY (`customer_id`)
        REFERENCES `customers` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT `fk_appointments_beautician` FOREIGN KEY (`beautician_id`)
        REFERENCES `beauticians` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT `fk_appointments_service` FOREIGN KEY (`service_id`)
        REFERENCES `services` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT `fk_appointments_time_slot` FOREIGN KEY (`time_slot_id`)
        REFERENCES `time_slots` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT `fk_appointments_offer` FOREIGN KEY (`offer_id`)
        REFERENCES `offers` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 10. payments (NO card details are ever stored!)
-- ---------------------------------------------------------------------
CREATE TABLE `payments` (
    `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
    `appointment_id` INT UNSIGNED NOT NULL,
    `customer_id` INT UNSIGNED NOT NULL,
    `transaction_ref` VARCHAR(80) NOT NULL,
    `payment_method` ENUM('cash', 'online_upi', 'online_card_gateway', 'online_netbanking') NOT NULL DEFAULT 'cash',
    `payment_status` ENUM('pending', 'paid', 'failed', 'refunded') NOT NULL DEFAULT 'pending',
    `subtotal_amount` DECIMAL(10,2) NOT NULL,
    `discount_amount` DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    `total_amount` DECIMAL(10,2) NOT NULL,
    `gateway_provider` VARCHAR(60) NULL COMMENT 'e.g., Razorpay/Stripe ready reference',
    `gateway_order_id` VARCHAR(120) NULL,
    `paid_at` DATETIME NULL,
    `notes` VARCHAR(255) NULL,
    `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    UNIQUE KEY `uq_payments_appointment` (`appointment_id`),
    UNIQUE KEY `uq_payments_tx_ref` (`transaction_ref`),
    KEY `idx_payments_customer` (`customer_id`),
    KEY `idx_payments_status` (`payment_status`),
    CONSTRAINT `fk_payments_appointment` FOREIGN KEY (`appointment_id`)
        REFERENCES `appointments` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT `fk_payments_customer` FOREIGN KEY (`customer_id`)
        REFERENCES `customers` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 11. reviews
-- ---------------------------------------------------------------------
CREATE TABLE `reviews` (
    `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
    `appointment_id` INT UNSIGNED NOT NULL,
    `customer_id` INT UNSIGNED NOT NULL,
    `service_id` INT UNSIGNED NOT NULL,
    `beautician_id` INT UNSIGNED NOT NULL,
    `rating` TINYINT UNSIGNED NOT NULL,
    `comment` TEXT NULL,
    `is_published` TINYINT(1) NOT NULL DEFAULT 1,
    `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    UNIQUE KEY `uq_reviews_appointment` (`appointment_id`),
    KEY `idx_reviews_service` (`service_id`),
    KEY `idx_reviews_beautician` (`beautician_id`),
    KEY `idx_reviews_customer` (`customer_id`),
    CONSTRAINT `chk_reviews_rating` CHECK (`rating` BETWEEN 1 AND 5),
    CONSTRAINT `fk_reviews_appointment` FOREIGN KEY (`appointment_id`)
        REFERENCES `appointments` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT `fk_reviews_customer` FOREIGN KEY (`customer_id`)
        REFERENCES `customers` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT `fk_reviews_service` FOREIGN KEY (`service_id`)
        REFERENCES `services` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT `fk_reviews_beautician` FOREIGN KEY (`beautician_id`)
        REFERENCES `beauticians` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 12. notifications
-- ---------------------------------------------------------------------
CREATE TABLE `notifications` (
    `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
    `user_id` INT UNSIGNED NOT NULL,
    `title` VARCHAR(150) NOT NULL,
    `message` VARCHAR(500) NOT NULL,
    `type` ENUM('booking', 'reminder', 'offer', 'system', 'review') NOT NULL DEFAULT 'system',
    `is_read` TINYINT(1) NOT NULL DEFAULT 0,
    `link_url` VARCHAR(255) NULL,
    `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    KEY `idx_notifications_user_read` (`user_id`, `is_read`),
    KEY `idx_notifications_created` (`created_at`),
    CONSTRAINT `fk_notifications_user` FOREIGN KEY (`user_id`)
        REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 13. salon_settings (admin-managed salon info & policies)
-- ---------------------------------------------------------------------
CREATE TABLE `salon_settings` (
    `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
    `salon_name` VARCHAR(150) NOT NULL,
    `tagline` VARCHAR(255) NULL,
    `email` VARCHAR(191) NOT NULL,
    `phone` VARCHAR(40) NOT NULL,
    `address` VARCHAR(500) NOT NULL,
    `city` VARCHAR(100) NOT NULL,
    `opening_time` TIME NOT NULL DEFAULT '09:00:00',
    `closing_time` TIME NOT NULL DEFAULT '20:00:00',
    `working_days` VARCHAR(120) NOT NULL DEFAULT 'Monday - Sunday',
    `currency_symbol` VARCHAR(10) NOT NULL DEFAULT '₹',
    `instagram_url` VARCHAR(255) NULL,
    `facebook_url` VARCHAR(255) NULL,
    `cancellation_policy` TEXT NULL,
    `about_story` TEXT NULL,
    `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
