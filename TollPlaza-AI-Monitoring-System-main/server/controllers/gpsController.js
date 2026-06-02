const pool = require('../config/db');

// Update vehicle GPS location
exports.updateLocation = async (req, res) => {
  const { vehicle_id, latitude, longitude, speed, heading, lane_id } = req.body;

  try {
    await pool.query(
      'INSERT INTO gps_tracking (vehicle_id, latitude, longitude, speed, heading, lane_id) VALUES (?, ?, ?, ?, ?, ?)',
      [vehicle_id, latitude, longitude, speed || null, heading || null, lane_id || null]
    );

    // Check for speeding
    if (speed && speed > 80) {
      await pool.query(
        'INSERT INTO alerts (alert_type, vehicle_id, lane_id, description, severity) VALUES (?, ?, ?, ?, ?)',
        ['speeding', vehicle_id, lane_id, `Vehicle exceeded speed limit: ${speed} km/h`, 'high']
      );
    }

    res.status(201).json({ message: 'Location updated successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// Get vehicle current location
exports.getVehicleLocation = async (req, res) => {
  const { vehicle_id } = req.params;

  try {
    const [locations] = await pool.query(
      'SELECT * FROM gps_tracking WHERE vehicle_id = ? ORDER BY timestamp DESC LIMIT 1',
      [vehicle_id]
    );

    if (locations.length === 0) {
      return res.status(404).json({ message: 'No location data found' });
    }

    res.json(locations[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// Get all active vehicles on highway
exports.getActiveVehicles = async (req, res) => {
  try {
    const [vehicles] = await pool.query(`
      SELECT gps.*, v.vehicle_number, v.vehicle_type, tl.lane_number
      FROM gps_tracking gps
      JOIN vehicles v ON gps.vehicle_id = v.id
      LEFT JOIN toll_lanes tl ON gps.lane_id = tl.id
      WHERE gps.timestamp > DATE_SUB(NOW(), INTERVAL 10 MINUTE)
      ORDER BY gps.timestamp DESC
    `);

    res.json(vehicles);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// Get route history
exports.getRouteHistory = async (req, res) => {
  const { vehicle_id } = req.params;
  const { from, to } = req.query;

  try {
    let query = 'SELECT * FROM gps_tracking WHERE vehicle_id = ?';
    const params = [vehicle_id];

    if (from) {
      query += ' AND timestamp >= ?';
      params.push(from);
    }
    if (to) {
      query += ' AND timestamp <= ?';
      params.push(to);
    }

    query += ' ORDER BY timestamp ASC';

    const [history] = await pool.query(query, params);
    res.json(history);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};
