const pool = require('../config/db');

// Get active bans
exports.getBans = async (req, res) => {
  try {
    const [bans] = await pool.query(`
      SELECT vb.*, v.vehicle_number, v.vehicle_type, u.username as banned_by_user
      FROM vehicle_bans vb
      JOIN vehicles v ON vb.vehicle_id = v.id
      LEFT JOIN users u ON vb.banned_by = u.id
      WHERE vb.is_active = TRUE AND vb.ban_end > NOW()
      ORDER BY vb.ban_start DESC
    `);

    // Auto-expire check
    await pool.query('UPDATE vehicle_bans SET is_active = FALSE WHERE ban_end <= NOW() AND is_active = TRUE');

    res.json(bans);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// Ban vehicle temporarily
exports.banVehicle = async (req, res) => {
  const { vehicle_id, ban_reason, ban_days } = req.body;
  const banned_by = req.user?.id;
  const banEnd = new Date();
  banEnd.setDate(banEnd.getDate() + (ban_days || 7));

  try {
    // Check existing active ban
    const [existing] = await pool.query(
      'SELECT * FROM vehicle_bans WHERE vehicle_id = ? AND is_active = TRUE AND ban_end > NOW()',
      [vehicle_id]
    );

    if (existing.length > 0) {
      return res.status(400).json({ message: 'Vehicle is already banned' });
    }

    await pool.query(
      'INSERT INTO vehicle_bans (vehicle_id, ban_reason, banned_by, ban_end) VALUES (?, ?, ?, ?)',
      [vehicle_id, ban_reason, banned_by, banEnd]
    );

    // Create alert
    const [vehicle] = await pool.query('SELECT vehicle_number FROM vehicles WHERE id = ?', [vehicle_id]);
    await pool.query(
      'INSERT INTO alerts (alert_type, vehicle_id, description, severity) VALUES (?, ?, ?, ?)',
      ['other', vehicle_id, `Vehicle ${vehicle[0].vehicle_number} temporarily banned: ${ban_reason}`, 'high']
    );

    res.status(201).json({ message: 'Vehicle banned successfully', ban_end: banEnd });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// Remove ban (unban)
exports.unbanVehicle = async (req, res) => {
  const { id } = req.params;
  try {
    await pool.query('UPDATE vehicle_bans SET is_active = FALSE WHERE id = ?', [id]);
    res.json({ message: 'Vehicle unbanned successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// Get ban history for vehicle
exports.getBanHistory = async (req, res) => {
  const { vehicle_id } = req.params;
  try {
    const [history] = await pool.query(
      'SELECT * FROM vehicle_bans WHERE vehicle_id = ? ORDER BY ban_start DESC',
      [vehicle_id]
    );
    res.json(history);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};
