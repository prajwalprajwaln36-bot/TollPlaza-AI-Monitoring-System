const pool = require('../config/db');
const path = require('path');
const fs = require('fs');

// Ensure uploads directory exists
const uploadsDir = path.join(__dirname, '../uploads/snapshots');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Get all snapshots
exports.getSnapshots = async (req, res) => {
  try {
    const [snapshots] = await pool.query(`
      SELECT cs.*, v.vehicle_number, c.camera_id, tl.lane_number
      FROM camera_snapshots cs
      LEFT JOIN vehicles v ON cs.vehicle_id = v.id
      LEFT JOIN cameras c ON cs.camera_id = c.id
      LEFT JOIN toll_lanes tl ON cs.lane_id = tl.id
      ORDER BY cs.capture_time DESC
    `);
    res.json(snapshots);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// Upload snapshot
exports.uploadSnapshot = async (req, res) => {
  const { vehicle_id, camera_id, lane_id, snapshot_type, metadata } = req.body;

  try {
    // Simulate file upload - in real app, use multer
    const image_path = `/uploads/snapshots/${Date.now()}_${vehicle_id || 'unknown'}.jpg`;
    const image_url = `http://localhost:5000${image_path}`;

    const [result] = await pool.query(
      'INSERT INTO camera_snapshots (vehicle_id, camera_id, lane_id, snapshot_type, image_path, image_url, metadata) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [vehicle_id, camera_id, lane_id, snapshot_type, image_path, image_url, metadata ? JSON.stringify(metadata) : null]
    );

    res.status(201).json({ message: 'Snapshot uploaded', snapshot_id: result.insertId, image_url });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// Get snapshots by vehicle
exports.getVehicleSnapshots = async (req, res) => {
  const { vehicle_id } = req.params;
  try {
    const [snapshots] = await pool.query(
      'SELECT * FROM camera_snapshots WHERE vehicle_id = ? ORDER BY capture_time DESC',
      [vehicle_id]
    );
    res.json(snapshots);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// Get snapshots by camera
exports.getCameraSnapshots = async (req, res) => {
  const { camera_id } = req.params;
  try {
    const [snapshots] = await pool.query(
      'SELECT * FROM camera_snapshots WHERE camera_id = ? ORDER BY capture_time DESC',
      [camera_id]
    );
    res.json(snapshots);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};
