-- Toll Plaza Management System Database (Enhanced)
-- Compatible with XAMPP/phpMyAdmin

DROP DATABASE IF EXISTS tollplaza;
CREATE DATABASE tollplaza;
USE tollplaza;

-- Users Table
CREATE TABLE users (
    id INT PRIMARY KEY AUTO_INCREMENT,
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    role ENUM('admin', 'user') DEFAULT 'user',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Vehicles Table (Enhanced with emergency flag and number plate detection)
CREATE TABLE vehicles (
    id INT PRIMARY KEY AUTO_INCREMENT,
    vehicle_number VARCHAR(20) UNIQUE NOT NULL,
    vehicle_type ENUM('bike', 'car', 'truck', 'bus', 'emergency') NOT NULL,
    owner_name VARCHAR(100) NOT NULL,
    rfid_tag VARCHAR(50) UNIQUE,
    is_emergency BOOLEAN DEFAULT FALSE,
    detected_plate VARCHAR(20),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Toll Lanes Table (Enhanced with traffic flow and prediction)
CREATE TABLE toll_lanes (
    id INT PRIMARY KEY AUTO_INCREMENT,
    lane_number INT UNIQUE NOT NULL,
    status ENUM('open', 'closed') DEFAULT 'open',
    vehicle_count INT DEFAULT 0,
    traffic_flow ENUM('low', 'medium', 'high', 'jammed') DEFAULT 'low',
    prediction_score DECIMAL(5,2) DEFAULT 0.00,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Transactions Table (Enhanced with QR payment and auto-pass)
CREATE TABLE transactions (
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

-- Cameras Table (Enhanced with CCTV monitoring)
CREATE TABLE cameras (
    id INT PRIMARY KEY AUTO_INCREMENT,
    camera_id VARCHAR(20) UNIQUE NOT NULL,
    location VARCHAR(100) NOT NULL,
    status ENUM('active', 'inactive', 'maintenance') DEFAULT 'active',
    camera_type ENUM('entry', 'exit', 'anpr', 'speed', 'overview') DEFAULT 'entry',
    stream_url VARCHAR(255),
    last_check TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Alerts Table (Enhanced)
CREATE TABLE alerts (
    id INT PRIMARY KEY AUTO_INCREMENT,
    alert_type ENUM('speeding', 'suspicious', 'no_payment', 'emergency', 'anpr_mismatch', 'blacklist_entry', 'duplicate_entry', 'other') NOT NULL,
    vehicle_id INT,
    camera_id INT,
    description TEXT,
    severity ENUM('low', 'medium', 'high', 'critical') DEFAULT 'medium',
    status ENUM('active', 'resolved') DEFAULT 'active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (vehicle_id) REFERENCES vehicles(id) ON DELETE SET NULL,
    FOREIGN KEY (camera_id) REFERENCES cameras(id) ON DELETE SET NULL
);

-- Notifications Table (New)
CREATE TABLE notifications (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT,
    title VARCHAR(100) NOT NULL,
    message TEXT NOT NULL,
    type ENUM('info', 'warning', 'error', 'success') DEFAULT 'info',
    is_read BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Traffic Predictions Table (New)
CREATE TABLE traffic_predictions (
    id INT PRIMARY KEY AUTO_INCREMENT,
    lane_id INT NOT NULL,
    predicted_flow ENUM('low', 'medium', 'high', 'jammed') NOT NULL,
    confidence_score DECIMAL(5,2) NOT NULL,
    predicted_time TIMESTAMP NOT NULL,
    actual_flow ENUM('low', 'medium', 'high', 'jammed'),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (lane_id) REFERENCES toll_lanes(id) ON DELETE CASCADE
);

-- ANPR Detection Logs Table (New)
CREATE TABLE anpr_logs (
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

-- Blacklist Vehicles Table (Enhanced for demo)
CREATE TABLE blacklist_vehicles (
    id INT PRIMARY KEY AUTO_INCREMENT,
    vehicle_id INT NOT NULL,
    reason TEXT,
    blacklisted_by INT,
    is_active BOOLEAN DEFAULT TRUE,
    blacklist_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (vehicle_id) REFERENCES vehicles(id) ON DELETE CASCADE,
    FOREIGN KEY (blacklisted_by) REFERENCES users(id) ON DELETE SET NULL
);

-- Sample Users (password: admin123 for admin, user123 for user1)
INSERT INTO users (username, email, password, role) VALUES
('admin', 'admin@tollplaza.com', '$2a$10$Cq2XNEc4y7rxlYkX6QA5M.M8J6QyaK3GOWz9UF1FF.A8vPgLUUL8i', 'admin'),
('user1', 'user1@tollplaza.com', '$2a$10$6ZseSP7K87J/ardNttIfuuiGsPfsx99juyH/siqaCMVDU4A2vQnaK', 'user');

-- Sample Vehicles (Including emergency vehicles)
INSERT INTO vehicles (vehicle_number, vehicle_type, owner_name, rfid_tag, is_emergency) VALUES
('KA01AB1234', 'car', 'John Doe', 'RFID001', FALSE),
('KA02CD5678', 'bike', 'Jane Smith', 'RFID002', FALSE),
('KA03EF9012', 'truck', 'Bob Johnson', 'RFID003', FALSE),
('KA04GH3456', 'bus', 'Alice Brown', 'RFID004', FALSE),
('KA05IJ7890', 'car', 'Charlie Wilson', 'RFID005', FALSE),
('EMG001', 'emergency', 'Fire Department', 'RFID_EMG1', TRUE),
('EMG002', 'emergency', 'Ambulance Service', 'RFID_EMG2', TRUE);

-- Sample Toll Lanes (Enhanced)
INSERT INTO toll_lanes (lane_number, status, vehicle_count, traffic_flow, prediction_score) VALUES
(1, 'open', 12, 'medium', 75.50),
(2, 'open', 8, 'low', 45.20),
(3, 'closed', 0, 'low', 10.00),
(4, 'open', 15, 'high', 88.30);

-- Sample Cameras (Enhanced with CCTV types)
INSERT INTO cameras (camera_id, location, status, camera_type, stream_url) VALUES
('CAM001', 'Lane 1 Entrance', 'active', 'anpr', '/stream/cam001'),
('CAM002', 'Lane 2 Entrance', 'active', 'anpr', '/stream/cam002'),
('CAM003', 'Lane 3 Entrance', 'inactive', 'entry', '/stream/cam003'),
('CAM004', 'Exit Gate', 'active', 'exit', '/stream/cam004'),
('CAM005', 'Lane 4 Entrance', 'active', 'anpr', '/stream/cam005'),
('CAM006', 'Overview - Plaza North', 'active', 'overview', '/stream/cam006'),
('CAM007', 'Speed Monitor Zone', 'active', 'speed', '/stream/cam007');

-- Sample Transactions (Enhanced with QR and emergency passes)
INSERT INTO transactions (vehicle_id, toll_lane_id, amount, payment_method, payment_status, is_emergency_pass) VALUES
(1, 1, 50.00, 'rfid', 'paid', FALSE),
(2, 2, 20.00, 'cash', 'paid', FALSE),
(3, 1, 100.00, 'fast_tag', 'paid', FALSE),
(4, 4, 80.00, 'qr_code', 'paid', FALSE),
(5, 2, 50.00, 'cash', 'pending', FALSE),
(1, 4, 50.00, 'rfid', 'paid', FALSE),
(3, 4, 100.00, 'fast_tag', 'paid', FALSE),
(6, 1, 0.00, 'fast_tag', 'auto_pass', TRUE),
(7, 2, 0.00, 'rfid', 'auto_pass', TRUE);

-- Default Toll Pricing Rules
INSERT IGNORE INTO toll_fee_rules (vehicle_type, base_fee) VALUES
('bike', 30.00),
('car', 80.00),
('truck', 180.00),
('bus', 150.00),
('vip', 0.00),
('emergency', 0.00);

-- Sample Alerts (Enhanced)
INSERT INTO alerts (alert_type, vehicle_id, camera_id, description, severity, status) VALUES
('speeding', 3, 7, 'Truck exceeded speed limit by 20km/h', 'high', 'active'),
('suspicious', 2, 2, 'Bike has no valid RFID tag', 'medium', 'active'),
('no_payment', 5, 4, 'Vehicle exited without payment', 'critical', 'active'),
('speeding', 4, 7, 'Bus exceeded speed limit by 15km/h', 'medium', 'resolved'),
('emergency', 6, 1, 'Emergency vehicle auto-passed Lane 1', 'low', 'resolved'),
('anpr_mismatch', 1, 1, 'Detected plate KA01AB9999 does not match KA01AB1234', 'medium', 'active');

-- Sample Notifications
INSERT INTO notifications (user_id, title, message, type, is_read) VALUES
(1, 'System Online', 'Toll Plaza AI System is now online', 'success', FALSE),
(1, 'Emergency Pass', 'Emergency vehicle EMG001 granted auto-pass', 'info', FALSE),
(1, 'Speed Alert', 'Vehicle KA03EF9012 exceeded speed limit', 'warning', FALSE),
(1, 'Lane 3 Closed', 'Lane 3 has been closed for maintenance', 'warning', TRUE),
(2, 'Payment Pending', 'Vehicle KA05IJ7890 has pending payment', 'error', FALSE);

-- Sample Blacklist Entries
INSERT INTO blacklist_vehicles (vehicle_id, reason, blacklisted_by, is_active) VALUES
(2, 'Repeated toll avoidance detected at Lane 2', 1, TRUE);

-- Sample Traffic Predictions
INSERT INTO traffic_predictions (lane_id, predicted_flow, confidence_score, predicted_time, actual_flow) VALUES
(1, 'high', 85.50, DATE_ADD(NOW(), INTERVAL 1 HOUR), NULL),
(2, 'medium', 72.30, DATE_ADD(NOW(), INTERVAL 1 HOUR), NULL),
(4, 'jammed', 91.20, DATE_ADD(NOW(), INTERVAL 30 MINUTE), NULL);

-- Sample ANPR Detection Logs
INSERT INTO anpr_logs (camera_id, vehicle_id, detected_plate, confidence, match_status) VALUES
(1, 1, 'KA01AB1234', 98.50, 'matched'),
(1, NULL, 'KA99XX9999', 65.20, 'unknown'),
(2, 2, 'KA02CD5678', 99.10, 'matched'),
(5, 3, 'KA03EF9012', 97.80, 'matched'),
(5, NULL, 'KA03EF0000', 45.60, 'mismatched');
