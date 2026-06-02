const pool = require('../config/db');

/**
 * Ensures that the database schema is synchronized with the application requirements.
 * This utility checks for missing tables and columns and applies ALTER TABLE statements safely.
 */
const syncSchema = async () => {
  console.log('🚀 Starting Database Schema Integrity Check...');

  try {
    // 1. Helper function for columns
    const addColumn = async (table, column, definition) => {
      try {
        const [columns] = await pool.query(`SHOW COLUMNS FROM \`${table}\` LIKE ?`, [column]);
        if (columns.length === 0) {
          console.log(`[SchemaSync] Table '${table}': Adding missing column '${column}'`);
          await pool.query(`ALTER TABLE \`${table}\` ADD COLUMN \`${column}\` ${definition}`);
        }
      } catch (err) {
        console.error(`[SchemaSync] Failed to add column ${column} to ${table}:`, err.message);
      }
    };

    // 2. Transactions Table Enhancements (Payments, Refunds, Penalties)
    await addColumn('transactions', 'base_amount', 'DECIMAL(10,2) DEFAULT 0.00');
    await addColumn('transactions', 'discount_amount', 'DECIMAL(10,2) DEFAULT 0.00');
    await addColumn('transactions', 'penalty_amount', 'DECIMAL(10,2) DEFAULT 0.00');
    await addColumn('transactions', 'cash_received', 'DECIMAL(10,2) DEFAULT 0.00');
    await addColumn('transactions', 'cash_returned', 'DECIMAL(10,2) DEFAULT 0.00');
    await addColumn('transactions', 'transaction_reference', 'VARCHAR(100)');
    await addColumn('transactions', 'is_refunded', 'BOOLEAN DEFAULT FALSE');
    await addColumn('transactions', 'refund_reason', 'TEXT');
    await addColumn('transactions', 'refund_transaction_id', 'VARCHAR(100)');
    await addColumn('transactions', 'receipt_generated', 'BOOLEAN DEFAULT FALSE');

    // 3. Vehicles Table Enhancements
    await addColumn('vehicles', 'phone_number', 'VARCHAR(20)');
    await addColumn('vehicles', 'address', 'TEXT');

    // 4. Create Penalties Table if missing
    await pool.query(`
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
      )
    `);

    // 5. Create FastTag Wallet Table if missing
    await pool.query(`
      CREATE TABLE IF NOT EXISTS fastag_wallet (
        id INT PRIMARY KEY AUTO_INCREMENT,
        vehicle_id INT NOT NULL UNIQUE,
        balance DECIMAL(10,2) DEFAULT 0.00,
        low_balance_threshold DECIMAL(10,2) DEFAULT 100.00,
        auto_recharge BOOLEAN DEFAULT FALSE,
        last_recharge TIMESTAMP NULL,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (vehicle_id) REFERENCES vehicles(id) ON DELETE CASCADE
      )
    `);

    // 6. Users Table Enhancements & Roles Modification
    try {
      await pool.query("ALTER TABLE users MODIFY COLUMN role VARCHAR(50) NOT NULL DEFAULT 'USER'");
      console.log("[SchemaSync] Table 'users': Modified column 'role' to VARCHAR(50)");
    } catch (err) {
      console.error("[SchemaSync] Failed to modify role column in users:", err.message);
    }
    
    await addColumn('users', 'full_name', 'VARCHAR(100)');
    await addColumn('users', 'phone', 'VARCHAR(20)');
    await addColumn('users', 'avatar', 'TEXT');
    await addColumn('users', 'is_online', 'BOOLEAN DEFAULT FALSE');
    await addColumn('users', 'last_login', 'TIMESTAMP NULL');

    // 7. Create Login History Table if missing
    await pool.query(`
      CREATE TABLE IF NOT EXISTS login_history (
        id INT PRIMARY KEY AUTO_INCREMENT,
        user_id INT NOT NULL,
        ip_address VARCHAR(45),
        user_agent VARCHAR(255),
        login_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      )
    `);

    console.log('✅ Database Schema is Synchronized.');
  } catch (err) {
    console.error('❌ Schema Synchronization Failed:', err.message);
  }
};

module.exports = syncSchema;
