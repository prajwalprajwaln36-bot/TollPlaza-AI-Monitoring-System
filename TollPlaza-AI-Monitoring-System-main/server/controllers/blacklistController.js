const pool = require('../config/db');
const validators = require('../utils/validators');

// Get blacklisted vehicles
exports.getBlacklist = async (req, res) => {
  try {
    const [blacklist] = await pool.query(`
      SELECT bl.*, v.vehicle_number, v.vehicle_type, v.owner_name, u.username as blacklisted_by_user
      FROM blacklist_vehicles bl
      JOIN vehicles v ON bl.vehicle_id = v.id
      LEFT JOIN users u ON bl.blacklisted_by = u.id
      WHERE bl.is_active = TRUE
      ORDER BY bl.blacklist_date DESC
    `);
    res.json(blacklist);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// Add vehicle to blacklist
exports.addToBlacklist = async (req, res) => {
  const { vehicle_id, reason } = req.body;
  const blacklisted_by = req.user?.id;

  const vehicleIdError = validators.validateVehicleId(vehicle_id);
  if (vehicleIdError) return res.status(400).json({ message: vehicleIdError });

  const reasonError = validators.validateReason(reason);
  if (reasonError) return res.status(400).json({ message: reasonError });

  if (!blacklisted_by) return res.status(401).json({ message: 'Authentication required' });

  try {
    const [vehicleExists] = await pool.query('SELECT id FROM vehicles WHERE id = ?', [vehicle_id]);
    if (vehicleExists.length === 0) return res.status(404).json({ message: 'Vehicle not found' });

    // Check if already blacklisted
    const [existing] = await pool.query(
      'SELECT * FROM blacklist_vehicles WHERE vehicle_id = ? AND is_active = TRUE',
      [vehicle_id]
    );

    if (existing.length > 0) {
      return res.status(400).json({ message: 'Vehicle already blacklisted' });
    }

    await pool.query(
      'INSERT INTO blacklist_vehicles (vehicle_id, reason, blacklisted_by, is_active) VALUES (?, ?, ?, TRUE)',
      [vehicle_id, reason, blacklisted_by]
    );

    // Create security alert
    const [vehicle] = await pool.query('SELECT vehicle_number FROM vehicles WHERE id = ?', [vehicle_id]);
    await pool.query(
      'INSERT INTO alerts (alert_type, vehicle_id, description, severity) VALUES (?, ?, ?, ?)',
      ['blacklist_entry', vehicle_id, `Vehicle ${vehicle[0].vehicle_number} added to blacklist: ${reason}`, 'high']
    );

    res.status(201).json({ message: 'Vehicle added to blacklist' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// Remove from blacklist
exports.removeFromBlacklist = async (req, res) => {
  const { id } = req.params;
  try {
    await pool.query('UPDATE blacklist_vehicles SET is_active = FALSE WHERE id = ?', [id]);
    res.json({ message: 'Vehicle removed from blacklist' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// Auto-detect blacklisted vehicle
exports.checkBlacklist = async (req, res) => {
  const { vehicle_number } = req.query;
  try {
    const [result] = await pool.query(`
      SELECT bl.*, v.vehicle_number
      FROM blacklist_vehicles bl
      JOIN vehicles v ON bl.vehicle_id = v.id
      WHERE v.vehicle_number = ? AND bl.is_active = TRUE
    `, [vehicle_number]);

    res.json({ is_blacklisted: result.length > 0, details: result[0] || null });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};
