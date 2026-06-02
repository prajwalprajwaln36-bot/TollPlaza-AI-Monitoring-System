const pool = require('../config/db');

// Get all toll prices
exports.getAllPrices = async (req, res) => {
  try {
    const [prices] = await pool.query('SELECT * FROM toll_fee_rules');
    res.json(prices);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// Update toll price
exports.updatePrice = async (req, res) => {
  const { vehicle_type, base_fee } = req.body;
  const admin_id = req.user?.id;
  const admin_name = req.user?.username || 'Admin';

  try {
    // Get old price first
    const [old] = await pool.query('SELECT base_fee FROM toll_fee_rules WHERE vehicle_type = ?', [vehicle_type]);
    const oldPrice = old.length > 0 ? old[0].base_fee : 0;

    // Update rule
    await pool.query(
      'INSERT INTO toll_fee_rules (vehicle_type, base_fee) VALUES (?, ?) ON DUPLICATE KEY UPDATE base_fee = ?',
      [vehicle_type, base_fee, base_fee]
    );

    // Log history
    // Ensure pricing_history exists, then log history
    await pool.query(`
      CREATE TABLE IF NOT EXISTS pricing_history (
        id INT AUTO_INCREMENT PRIMARY KEY,
        vehicle_type VARCHAR(64) NOT NULL,
        old_price DECIMAL(10,2) DEFAULT 0,
        new_price DECIMAL(10,2) DEFAULT 0,
        modified_by VARCHAR(128),
        modified_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);
    await pool.query(
      'INSERT INTO pricing_history (vehicle_type, old_price, new_price, modified_by) VALUES (?, ?, ?, ?)',
      [vehicle_type, oldPrice, base_fee, admin_name]
    );

    res.json({ message: 'Price updated successfully', vehicle_type, new_price: base_fee });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// Get pricing history
exports.getPricingHistory = async (req, res) => {
  try {
    const [history] = await pool.query('SELECT * FROM pricing_history ORDER BY modified_at DESC LIMIT 50');
    res.json(history);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// Batch update toll prices (expects { updates: [{ vehicle_type, base_fee }, ...] })
exports.updatePricesBatch = async (req, res) => {
  const { updates } = req.body;
  const admin_id = req.user?.id;
  const admin_name = req.user?.username || 'Admin';

  if (!Array.isArray(updates) || updates.length === 0) {
    return res.status(400).json({ message: 'Invalid updates payload' });
  }

  let conn;
  try {
    conn = await pool.getConnection();
    await conn.beginTransaction();

    // Ensure pricing_history exists before batch logging
    await conn.query(`
      CREATE TABLE IF NOT EXISTS pricing_history (
        id INT AUTO_INCREMENT PRIMARY KEY,
        vehicle_type VARCHAR(64) NOT NULL,
        old_price DECIMAL(10,2) DEFAULT 0,
        new_price DECIMAL(10,2) DEFAULT 0,
        modified_by VARCHAR(128),
        modified_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);

    for (const u of updates) {
      const vehicle_type = u.vehicle_type;
      const base_fee = parseFloat(u.base_fee) || 0;

      const [old] = await conn.query('SELECT base_fee FROM toll_fee_rules WHERE vehicle_type = ?', [vehicle_type]);
      const oldPrice = old.length > 0 ? old[0].base_fee : 0;

      await conn.query(
        'INSERT INTO toll_fee_rules (vehicle_type, base_fee) VALUES (?, ?) ON DUPLICATE KEY UPDATE base_fee = ?',
        [vehicle_type, base_fee, base_fee]
      );

      await conn.query(
        'INSERT INTO pricing_history (vehicle_type, old_price, new_price, modified_by) VALUES (?, ?, ?, ?)',
        [vehicle_type, oldPrice, base_fee, admin_name]
      );
    }

    await conn.commit();
    res.json({ message: 'Batch update successful', updated: updates.length });
  } catch (err) {
    if (conn) await conn.rollback();
    console.error(err);
    res.status(500).json({ message: 'Server error during batch update' });
  } finally {
    if (conn) conn.release();
  }
};
