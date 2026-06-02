const pool = require('../config/db');
const bcrypt = require('bcryptjs');

(async () => {
  try {
    console.log('Running migration...');
    
    // Check if name column exists, if not add it
    const [columns] = await pool.query("SHOW COLUMNS FROM users");
    const hasName = columns.some(col => col.Field === 'name');
    if (!hasName) {
      await pool.query("ALTER TABLE users ADD COLUMN name VARCHAR(100) AFTER id");
      console.log('Added name column to users table');
    }
    
    // Modify role column to ENUM('ADMIN', 'OPERATOR')
    await pool.query("ALTER TABLE users MODIFY COLUMN role ENUM('ADMIN', 'OPERATOR') NOT NULL DEFAULT 'OPERATOR'");
    console.log('Modified role column to ENUM("ADMIN", "OPERATOR")');

    // Seed default users:
    const adminHash = await bcrypt.hash('Admin@123!', 10);
    const operatorHash = await bcrypt.hash('Operator@123!', 10);

    // Delete existing seeded users if any, to avoid duplicates
    await pool.query("DELETE FROM users WHERE email IN ('admin@example.com', 'operator@example.com')");
    
    await pool.query(
      "INSERT INTO users (name, username, email, password, role) VALUES (?, ?, ?, ?, ?)",
      ['Admin User', 'admin_user', 'admin@example.com', adminHash, 'ADMIN']
    );
    console.log('Seeded Admin user');

    await pool.query(
      "INSERT INTO users (name, username, email, password, role) VALUES (?, ?, ?, ?, ?)",
      ['Operator User', 'operator_user', 'operator@example.com', operatorHash, 'OPERATOR']
    );
    console.log('Seeded Operator user');

    console.log('Migration completed successfully!');
  } catch (err) {
    console.error('Migration failed:', err);
  } finally {
    await pool.end();
  }
})();
