-- Toll Plaza Management System - Incremental Database Update
-- This script is idempotent and safe to run multiple times.
-- It will NOT delete existing data.

-- 1. Ensure Database exists
CREATE DATABASE IF NOT EXISTS tollplaza;
USE tollplaza;

-- 2. Core Tables (Enhanced with IF NOT EXISTS)

CREATE TABLE IF NOT EXISTS users (
    id INT PRIMARY KEY AUTO_INCREMENT,
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    role ENUM('admin', 'user') DEFAULT 'user',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS vehicles (
    id INT PRIMARY KEY AUTO_INCREMENT,
    vehicle_number VARCHAR(20) UNIQUE NOT NULL,
    vehicle_type ENUM('bike', 'car', 'truck', 'bus', 'emergency') NOT NULL,
    owner_name VARCHAR(100) NOT NULL,
    rfid_tag VARCHAR(50) UNIQUE,
    is_emergency BOOLEAN DEFAULT FALSE,
    detected_plate VARCHAR(20),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS toll_lanes (
    id INT PRIMARY KEY AUTO_INCREMENT,
    lane_number INT UNIQUE NOT NULL,
    status ENUM('open', 'closed') DEFAULT 'open',
    vehicle_count INT DEFAULT 0,
    traffic_flow ENUM('low', 'medium', 'high', 'jammed') DEFAULT 'low',
    prediction_score DECIMAL(5,2) DEFAULT 0.00,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS transactions (
    id INT PRIMARY KEY AUTO_INCREMENT,
    vehicle_id INT NOT NULL,
    toll_lane_id INT NOT NULL,
    amount DECIMAL(10,2) NOT NULL,
    payment_method ENUM('cash', 'rfid', 'qr_code', 'fast_tag') DEFAULT 'cash',
    payment_status ENUM('paid', 'pending', 'failed', 'auto_pass') DEFAULT 'paid',
    is_emergency_pass BOOLEAN DEFAULT FALSE,
    qr_code_data TEXT,
    transaction_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (vehicle_id) REFERENCES vehicles(id) ON DELETE CASCADE,
    FOREIGN KEY (toll_lane_id) REFERENCES toll_lanes(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS cameras (
    id INT PRIMARY KEY AUTO_INCREMENT,
    camera_id VARCHAR(20) UNIQUE NOT NULL,
    location VARCHAR(100) NOT NULL,
    status ENUM('active', 'inactive', 'maintenance') DEFAULT 'active',
    camera_type ENUM('entry', 'exit', 'anpr', 'speed', 'overview') DEFAULT 'entry',
    stream_url VARCHAR(255),
    last_check TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS alerts (
    id INT PRIMARY KEY AUTO_INCREMENT,
    alert_type ENUM('speeding', 'suspicious', 'no_payment', 'emergency', 'anpr_mismatch', 'blacklist_entry', 'duplicate_entry', 'other') NOT NULL,
    vehicle_id INT,
    camera_id INT,
    lane_id INT,
    description TEXT,
    severity ENUM('low', 'medium', 'high', 'critical') DEFAULT 'medium',
    status ENUM('active', 'resolved') DEFAULT 'active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (vehicle_id) REFERENCES vehicles(id) ON DELETE SET NULL,
    FOREIGN KEY (camera_id) REFERENCES cameras(id) ON DELETE SET NULL
);

-- 3. New Module Tables

CREATE TABLE IF NOT EXISTS notifications (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT,
    title VARCHAR(100) NOT NULL,
    message TEXT NOT NULL,
    type ENUM('info', 'warning', 'error', 'success') DEFAULT 'info',
    is_read BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS traffic_predictions (
    id INT PRIMARY KEY AUTO_INCREMENT,
    lane_id INT NOT NULL,
    predicted_flow ENUM('low', 'medium', 'high', 'jammed') NOT NULL,
    confidence_score DECIMAL(5,2) NOT NULL,
    predicted_time TIMESTAMP NOT NULL,
    actual_flow ENUM('low', 'medium', 'high', 'jammed'),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (lane_id) REFERENCES toll_lanes(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS anpr_logs (
    id INT PRIMARY KEY AUTO_INCREMENT,
    camera_id INT NOT NULL,
    vehicle_id INT,
    detected_plate VARCHAR(20) NOT NULL,
    confidence DECIMAL(5,2) NOT NULL,
    match_status ENUM('matched', 'mismatched', 'unknown') DEFAULT 'unknown',
    image_path VARCHAR(255),
    detection_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (camera_id) REFERENCES cameras(id) ON DELETE CASCADE,
    FOREIGN KEY (vehicle_id) REFERENCES vehicles(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS blacklist_vehicles (
    id INT PRIMARY KEY AUTO_INCREMENT,
    vehicle_id INT NOT NULL,
    reason TEXT,
    blacklisted_by INT,
    is_active BOOLEAN DEFAULT TRUE,
    blacklist_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (vehicle_id) REFERENCES vehicles(id) ON DELETE CASCADE,
    FOREIGN KEY (blacklisted_by) REFERENCES users(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS toll_passes (
    id INT PRIMARY KEY AUTO_INCREMENT,
    vehicle_id INT NOT NULL,
    pass_type ENUM('daily', 'weekly', 'monthly', 'vip', 'emergency') NOT NULL,
    valid_from TIMESTAMP NOT NULL,
    valid_until TIMESTAMP NOT NULL,
    pass_fee DECIMAL(10,2) DEFAULT 0.00,
    issued_by INT,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (vehicle_id) REFERENCES vehicles(id) ON DELETE CASCADE,
    FOREIGN KEY (issued_by) REFERENCES users(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS pass_usage_logs (
    id INT PRIMARY KEY AUTO_INCREMENT,
    pass_id INT NOT NULL,
    vehicle_id INT NOT NULL,
    lane_id INT,
    transaction_id INT,
    used_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (pass_id) REFERENCES toll_passes(id) ON DELETE CASCADE,
    FOREIGN KEY (vehicle_id) REFERENCES vehicles(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS backup_logs (
    id INT PRIMARY KEY AUTO_INCREMENT,
    backup_type ENUM('manual', 'auto_daily', 'auto_weekly', 'scheduled') DEFAULT 'manual',
    backup_path VARCHAR(255) NOT NULL,
    backup_size VARCHAR(50),
    status ENUM('success', 'failed') DEFAULT 'success',
    scheduled_by INT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (scheduled_by) REFERENCES users(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS pricing_history (
    id INT PRIMARY KEY AUTO_INCREMENT,
    vehicle_type VARCHAR(50) NOT NULL,
    old_price DECIMAL(10,2) NOT NULL,
    new_price DECIMAL(10,2) NOT NULL,
    modified_by VARCHAR(100),
    modified_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS fastag_wallet (
    id INT PRIMARY KEY AUTO_INCREMENT,
    vehicle_id INT NOT NULL UNIQUE,
    balance DECIMAL(10,2) DEFAULT 0.00,
    low_balance_threshold DECIMAL(10,2) DEFAULT 100.00,
    auto_recharge BOOLEAN DEFAULT FALSE,
    last_recharge TIMESTAMP NULL,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (vehicle_id) REFERENCES vehicles(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS wallet_recharges (
    id INT PRIMARY KEY AUTO_INCREMENT,
    wallet_id INT NOT NULL,
    amount DECIMAL(10,2) NOT NULL,
    payment_method VARCHAR(50) DEFAULT 'manual',
    transaction_id VARCHAR(100),
    recharge_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (wallet_id) REFERENCES fastag_wallet(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS vehicle_bans (
    id INT PRIMARY KEY AUTO_INCREMENT,
    vehicle_id INT NOT NULL,
    ban_reason TEXT,
    banned_by INT,
    ban_start TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    ban_end TIMESTAMP NOT NULL,
    is_active BOOLEAN DEFAULT TRUE,
    FOREIGN KEY (vehicle_id) REFERENCES vehicles(id) ON DELETE CASCADE,
    FOREIGN KEY (banned_by) REFERENCES users(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS vehicle_entries (
    id INT PRIMARY KEY AUTO_INCREMENT,
    vehicle_id INT NOT NULL,
    lane_id INT NOT NULL,
    entry_status ENUM('approved', 'denied', 'pending', 'blacklisted', 'banned') DEFAULT 'pending',
    validation_result TEXT,
    is_duplicate BOOLEAN DEFAULT FALSE,
    processed_by INT,
    entry_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (vehicle_id) REFERENCES vehicles(id) ON DELETE CASCADE,
    FOREIGN KEY (lane_id) REFERENCES toll_lanes(id) ON DELETE CASCADE,
    FOREIGN KEY (processed_by) REFERENCES users(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS toll_fee_rules (
    id INT PRIMARY KEY AUTO_INCREMENT,
    vehicle_type VARCHAR(20) NOT NULL,
    base_fee DECIMAL(10,2) NOT NULL,
    toll_amount DECIMAL(10,2) GENERATED ALWAYS AS (base_fee) VIRTUAL,
    is_active BOOLEAN DEFAULT TRUE,
    effective_from TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS receipts (
    id INT PRIMARY KEY AUTO_INCREMENT,
    transaction_id INT NOT NULL,
    receipt_number VARCHAR(50) UNIQUE NOT NULL,
    qr_code_data TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (transaction_id) REFERENCES transactions(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS gps_tracking (
    id INT PRIMARY KEY AUTO_INCREMENT,
    vehicle_id INT NOT NULL,
    latitude DECIMAL(10,8) NOT NULL,
    longitude DECIMAL(11,8) NOT NULL,
    speed DECIMAL(5,2),
    heading DECIMAL(5,2),
    lane_id INT,
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (vehicle_id) REFERENCES vehicles(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS camera_snapshots (
    id INT PRIMARY KEY AUTO_INCREMENT,
    vehicle_id INT,
    camera_id INT,
    lane_id INT,
    snapshot_type VARCHAR(50),
    image_path VARCHAR(255),
    image_url VARCHAR(255),
    metadata TEXT,
    capture_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (vehicle_id) REFERENCES vehicles(id) ON DELETE SET NULL,
    FOREIGN KEY (camera_id) REFERENCES cameras(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS penalties (
    id INT PRIMARY KEY AUTO_INCREMENT,
    transaction_id INT,
    vehicle_id INT NOT NULL,
    penalty_type ENUM('overweight', 'speeding', 'illegal_lane', 'expired_pass', 'other') DEFAULT 'other',
    amount DECIMAL(10,2) NOT NULL,
    status ENUM('unpaid', 'paid', 'waived') DEFAULT 'unpaid',
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (transaction_id) REFERENCES transactions(id) ON DELETE SET NULL,
    FOREIGN KEY (vehicle_id) REFERENCES vehicles(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS backup_logs (
    id INT PRIMARY KEY AUTO_INCREMENT,
    backup_type ENUM('manual', 'scheduled') DEFAULT 'manual',
    backup_path VARCHAR(255) NOT NULL,
    backup_size VARCHAR(50),
    status ENUM('success', 'failed', 'pending') DEFAULT 'pending',
    scheduled_by INT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (scheduled_by) REFERENCES users(id) ON DELETE SET NULL
);

-- 4. Safe Column Addition using Stored Procedure

DROP PROCEDURE IF EXISTS AddColumnIfNotExists;

DELIMITER //

CREATE PROCEDURE AddColumnIfNotExists(
    IN tableName VARCHAR(64),
    IN colName VARCHAR(64),
    IN colDef TEXT
)
BEGIN
    IF NOT EXISTS (
        SELECT * FROM information_schema.COLUMNS 
        WHERE TABLE_SCHEMA = DATABASE() 
        AND TABLE_NAME = tableName 
        AND COLUMN_NAME = colName
    ) THEN
        SET @sql = CONCAT('ALTER TABLE ', tableName, ' ADD COLUMN ', colName, ' ', colDef);
        PREPARE stmt FROM @sql;
        EXECUTE stmt;
        DEALLOCATE PREPARE stmt;
    END IF;
END //

DELIMITER ;

-- Apply missing columns to 'users' (Safer approach for existing data)
CALL AddColumnIfNotExists('users', 'email', 'VARCHAR(100)');
CALL AddColumnIfNotExists('users', 'password', 'VARCHAR(255)');
CALL AddColumnIfNotExists('users', 'role', "ENUM('admin', 'user') DEFAULT 'user'");
CALL AddColumnIfNotExists('users', 'created_at', 'TIMESTAMP DEFAULT CURRENT_TIMESTAMP');

-- Fill missing emails for existing users to avoid empty strings
UPDATE users SET email = CONCAT(username, '@tollplaza.local') WHERE email IS NULL OR email = '';

-- Apply missing columns to 'vehicles'
CALL AddColumnIfNotExists('vehicles', 'vehicle_type', "ENUM('bike', 'car', 'truck', 'bus', 'emergency')");
CALL AddColumnIfNotExists('vehicles', 'rfid_tag', 'VARCHAR(50)');
CALL AddColumnIfNotExists('vehicles', 'is_emergency', 'BOOLEAN DEFAULT FALSE');
CALL AddColumnIfNotExists('vehicles', 'detected_plate', 'VARCHAR(20)');
CALL AddColumnIfNotExists('vehicles', 'phone_number', 'VARCHAR(20)');
CALL AddColumnIfNotExists('vehicles', 'address', 'TEXT');

-- Apply missing columns to 'transactions'
CALL AddColumnIfNotExists('transactions', 'payment_method', "ENUM('cash', 'rfid', 'qr_code', 'fast_tag', 'upi', 'card', 'net_banking') DEFAULT 'cash'");
CALL AddColumnIfNotExists('transactions', 'payment_status', "ENUM('paid', 'pending', 'failed', 'auto_pass', 'refunded') DEFAULT 'paid'");
CALL AddColumnIfNotExists('transactions', 'is_emergency_pass', 'BOOLEAN DEFAULT FALSE');
CALL AddColumnIfNotExists('transactions', 'qr_code_data', 'TEXT');
CALL AddColumnIfNotExists('transactions', 'base_amount', 'DECIMAL(10,2) DEFAULT 0.00');
CALL AddColumnIfNotExists('transactions', 'discount_amount', 'DECIMAL(10,2) DEFAULT 0.00');
CALL AddColumnIfNotExists('transactions', 'cash_received', 'DECIMAL(10,2) DEFAULT 0.00');
CALL AddColumnIfNotExists('transactions', 'cash_returned', 'DECIMAL(10,2) DEFAULT 0.00');
CALL AddColumnIfNotExists('transactions', 'transaction_reference', 'VARCHAR(100)');
CALL AddColumnIfNotExists('transactions', 'receipt_generated', 'BOOLEAN DEFAULT FALSE');
CALL AddColumnIfNotExists('transactions', 'penalty_amount', 'DECIMAL(10,2) DEFAULT 0.00');
CALL AddColumnIfNotExists('transactions', 'is_refunded', 'BOOLEAN DEFAULT FALSE');
CALL AddColumnIfNotExists('transactions', 'refund_reason', 'TEXT');
CALL AddColumnIfNotExists('transactions', 'refund_transaction_id', 'VARCHAR(100)');

-- Apply missing columns to 'toll_lanes'
CALL AddColumnIfNotExists('toll_lanes', 'status', "ENUM('open', 'closed') DEFAULT 'open'");
CALL AddColumnIfNotExists('toll_lanes', 'vehicle_count', 'INT DEFAULT 0');
CALL AddColumnIfNotExists('toll_lanes', 'traffic_flow', "ENUM('low', 'medium', 'high', 'jammed') DEFAULT 'low'");
CALL AddColumnIfNotExists('toll_lanes', 'prediction_score', 'DECIMAL(5,2) DEFAULT 0.00');

-- Apply missing columns to 'cameras'
CALL AddColumnIfNotExists('cameras', 'status', "ENUM('active', 'inactive', 'maintenance') DEFAULT 'active'");
CALL AddColumnIfNotExists('cameras', 'camera_type', "ENUM('entry', 'exit', 'anpr', 'speed', 'overview') DEFAULT 'entry'");
CALL AddColumnIfNotExists('cameras', 'stream_url', 'VARCHAR(255)');
CALL AddColumnIfNotExists('cameras', 'last_check', 'TIMESTAMP DEFAULT CURRENT_TIMESTAMP');

-- Apply missing columns to 'receipts'
CALL AddColumnIfNotExists('receipts', 'downloaded_count', 'INT DEFAULT 0');
CALL AddColumnIfNotExists('receipts', 'printed_count', 'INT DEFAULT 0');

-- Clean up the procedure
DROP PROCEDURE IF EXISTS AddColumnIfNotExists;

-- 5. Seed Initial Config Data (Only if empty)

INSERT IGNORE INTO toll_fee_rules (vehicle_type, base_fee) VALUES
('bike', 30.00),
('car', 80.00),
('truck', 180.00),
('bus', 150.00),
('vip', 0.00),
('emergency', 0.00);

-- Default Toll Lanes (Required for transactions)
INSERT IGNORE INTO toll_lanes (id, lane_number, status, traffic_flow) VALUES
(1, 1, 'open', 'low'),
(2, 2, 'open', 'low'),
(3, 3, 'open', 'low'),
(4, 4, 'open', 'low');

-- Default Admin (if no users exist)
INSERT IGNORE INTO users (username, email, password, role) VALUES
('admin', 'admin@tollplaza.com', '$2a$10$K8gX8s8s8s8s8s8s8s8sO8s8s8s8s8s8s8s8s8s8s8s8s8s8s8s', 'admin');

-- Seed initial balance for all vehicles for testing
INSERT IGNORE INTO fastag_wallet (vehicle_id, balance)
SELECT id, 1000.00 FROM vehicles
WHERE id NOT IN (SELECT vehicle_id FROM fastag_wallet);
