const pool = require('../config/db');

// Block a vehicle
exports.blockVehicle = async (req, res) => {
  const { vehicle_number, reason, severity, notes } = req.body;
  const blocked_by = req.user?.username || 'Admin';

  try {
    await pool.query(
      `INSERT INTO blocked_vehicles (vehicle_number, reason, severity, notes, blocked_by) 
       VALUES (?, ?, ?, ?, ?) 
       ON DUPLICATE KEY UPDATE reason = ?, severity = ?, notes = ?, status = 'blocked', blocked_by = ?, blocked_at = NOW()`,
      [vehicle_number, reason, severity, notes, blocked_by, reason, severity, notes, blocked_by]
    );

    // Generate security alert
    await pool.query(
      "INSERT INTO notifications (title, message, type) VALUES (?, ?, ?)",
      ['SECURITY ALERT', `Vehicle ${vehicle_number} has been BLACKLISTED. Status: CRITICAL`, 'danger']
    );

    res.json({ message: `Vehicle ${vehicle_number} has been blocked successfully.` });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// Restore/Unblock a vehicle
exports.restoreVehicle = async (req, res) => {
  const { id } = req.params;
  const restored_by = req.user?.username || 'Admin';

  try {
    await pool.query(
      "UPDATE blocked_vehicles SET status = 'restored', restored_at = NOW(), restored_by = ? WHERE id = ?",
      [restored_by, id]
    );
    res.json({ message: 'Vehicle access restored successfully.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// Get all blocked vehicles
exports.getBlocklist = async (req, res) => {
  try {
    const [list] = await pool.query("SELECT * FROM blocked_vehicles ORDER BY blocked_at DESC");
    res.json(list);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// Get security analytics
exports.getSecurityStats = async (req, res) => {
  try {
    const [total] = await pool.query("SELECT COUNT(*) as count FROM blocked_vehicles");
    const [active] = await pool.query("SELECT COUNT(*) as count FROM blocked_vehicles WHERE status = 'blocked'");
    const [restored] = await pool.query("SELECT COUNT(*) as count FROM blocked_vehicles WHERE status = 'restored'");
    const [critical] = await pool.query("SELECT COUNT(*) as count FROM blocked_vehicles WHERE severity = 'critical' AND status = 'blocked'");
    
    res.json({
      totalBlocked: total[0].count,
      activeThreats: active[0].count,
      restoredCount: restored[0].count,
      criticalThreats: critical[0].count
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};
