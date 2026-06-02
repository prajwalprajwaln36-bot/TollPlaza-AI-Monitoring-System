const pool = require('../config/db');

async function setup() {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS blocked_vehicles (
        id INT AUTO_INCREMENT PRIMARY KEY,
        vehicle_number VARCHAR(20) UNIQUE NOT NULL,
        reason TEXT,
        severity ENUM('low', 'medium', 'high', 'critical') DEFAULT 'medium',
        notes TEXT,
        blocked_by VARCHAR(100),
        blocked_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        status ENUM('blocked', 'restored') DEFAULT 'blocked',
        restored_at TIMESTAMP NULL,
        restored_by VARCHAR(100)
      )
    `);
    console.log('blocked_vehicles table ready');
    process.exit(0);
  } catch (err) {
    console.error('Error creating table:', err);
    process.exit(1);
  }
}

setup();
