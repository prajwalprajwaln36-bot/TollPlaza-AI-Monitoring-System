const pool = require('../config/db');

exports.getCameras = async (req, res) => {
  try {
    const [cameras] = await pool.query('SELECT * FROM cameras');
    res.json(cameras);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.updateCameraStatus = async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;
  try {
    await pool.query('UPDATE cameras SET status = ?, last_check = CURRENT_TIMESTAMP WHERE id = ?', [status, id]);
    res.json({ message: 'Camera status updated successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};
