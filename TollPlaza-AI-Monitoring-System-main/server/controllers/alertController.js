const pool = require('../config/db');

exports.getAlerts = async (req, res) => {
  try {
    const [alerts] = await pool.query(`
      SELECT a.*, v.vehicle_number, c.camera_id
      FROM alerts a
      LEFT JOIN vehicles v ON a.vehicle_id = v.id
      LEFT JOIN cameras c ON a.camera_id = c.id
      ORDER BY a.created_at DESC
    `);
    res.json(alerts);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.addAlert = async (req, res) => {
  const { alert_type, vehicle_id, camera_id, description } = req.body;
  try {
    await pool.query(
      'INSERT INTO alerts (alert_type, vehicle_id, camera_id, description) VALUES (?, ?, ?, ?)',
      [alert_type, vehicle_id, camera_id, description]
    );
    res.status(201).json({ message: 'Alert added successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.updateAlertStatus = async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;
  try {
    await pool.query('UPDATE alerts SET status = ? WHERE id = ?', [status, id]);
    res.json({ message: 'Alert status updated successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};
