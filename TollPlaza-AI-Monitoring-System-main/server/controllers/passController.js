const pool = require('../config/db');

// Get all passes
exports.getPasses = async (req, res) => {
  try {
    const [passes] = await pool.query(`
      SELECT tp.*, v.vehicle_number, v.vehicle_type, u.username as issued_by_user
      FROM toll_passes tp
      JOIN vehicles v ON tp.vehicle_id = v.id
      LEFT JOIN users u ON tp.issued_by = u.id
      ORDER BY tp.created_at DESC
    `);
    res.json(passes);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// Issue new pass
exports.issuePass = async (req, res) => {
  const { vehicle_id, pass_type, valid_days } = req.body;
  const issued_by = req.user?.id;

  const passFees = {
    'daily': 50,
    'weekly': 200,
    'monthly': 1000,
    'vip': 5000,
    'emergency': 0
  };

  const fee = passFees[pass_type] || 50;
  const validFrom = new Date();
  const validUntil = new Date();
  validUntil.setDate(validUntil.getDate() + (valid_days || (pass_type === 'daily' ? 1 : pass_type === 'weekly' ? 7 : 30)));

  try {
    // Check if active pass already exists
    const [existing] = await pool.query(
      'SELECT * FROM toll_passes WHERE vehicle_id = ? AND is_active = TRUE AND valid_until > NOW()',
      [vehicle_id]
    );

    if (existing.length > 0) {
      return res.status(400).json({ message: 'Active pass already exists for this vehicle' });
    }

    const [result] = await pool.query(
      'INSERT INTO toll_passes (vehicle_id, pass_type, valid_from, valid_until, pass_fee, issued_by) VALUES (?, ?, ?, ?, ?, ?)',
      [vehicle_id, pass_type, validFrom, validUntil, fee, issued_by]
    );

    res.status(201).json({ message: 'Pass issued successfully', pass_id: result.insertId });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// Get pass usage history
exports.getPassUsage = async (req, res) => {
  const { pass_id } = req.params;
  try {
    const [usage] = await pool.query(`
      SELECT pul.*, v.vehicle_number, tl.lane_number, t.amount
      FROM pass_usage_logs pul
      JOIN vehicles v ON pul.vehicle_id = v.id
      LEFT JOIN toll_lanes tl ON pul.lane_id = tl.id
      LEFT JOIN transactions t ON pul.transaction_id = t.id
      WHERE pul.pass_id = ?
      ORDER BY pul.used_at DESC
    `, [pass_id]);
    res.json(usage);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// Renew pass
exports.renewPass = async (req, res) => {
  const { id } = req.params;
  const { valid_days } = req.body;

  try {
    const [pass] = await pool.query('SELECT * FROM toll_passes WHERE id = ?', [id]);
    if (pass.length === 0) return res.status(404).json({ message: 'Pass not found' });

    const validUntil = new Date(pass[0].valid_until);
    validUntil.setDate(validUntil.getDate() + (valid_days || 30));

    await pool.query(
      'UPDATE toll_passes SET valid_until = ?, is_active = TRUE WHERE id = ?',
      [validUntil, id]
    );

    res.json({ message: 'Pass renewed successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// Check valid pass for vehicle
exports.checkPass = async (req, res) => {
  const { vehicle_id } = req.query;
  try {
    const [passes] = await pool.query(
      'SELECT * FROM toll_passes WHERE vehicle_id = ? AND is_active = TRUE AND valid_until > NOW()',
      [vehicle_id]
    );
    res.json({ has_valid_pass: passes.length > 0, pass: passes[0] || null });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};
