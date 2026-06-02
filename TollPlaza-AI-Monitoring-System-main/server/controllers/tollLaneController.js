const pool = require('../config/db');

exports.getLanes = async (req, res) => {
  try {
    const [lanes] = await pool.query('SELECT * FROM toll_lanes');
    res.json(lanes);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.updateLaneStatus = async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;
  try {
    await pool.query('UPDATE toll_lanes SET status = ? WHERE id = ?', [status, id]);
    res.json({ message: 'Lane status updated successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.createLane = async (req, res) => {
  const { lane_number, status, traffic_flow, prediction_score } = req.body;
  
  if (!lane_number) {
    return res.status(400).json({ message: 'Lane number is required' });
  }

  try {
    // 1. Verify lane number uniqueness
    const [existing] = await pool.query('SELECT id FROM toll_lanes WHERE lane_number = ?', [lane_number]);
    if (existing.length > 0) {
      return res.status(400).json({ message: `Lane number ${lane_number} already exists on the grid.` });
    }

    // 2. Insert new lane node
    const finalStatus = status || 'open';
    const finalFlow = traffic_flow || 'low';
    const finalScore = prediction_score || (Math.random() * 30 + 40); // Random score between 40 and 70

    const [result] = await pool.query(
      'INSERT INTO toll_lanes (lane_number, status, vehicle_count, traffic_flow, prediction_score) VALUES (?, ?, 0, ?, ?)',
      [lane_number, finalStatus, finalFlow, finalScore]
    );

    const [newLane] = await pool.query('SELECT * FROM toll_lanes WHERE id = ?', [result.insertId]);

    res.status(201).json({
      message: 'Lane Node successfully deployed on the neural grid.',
      lane: newLane[0]
    });
  } catch (err) {
    console.error('Error creating lane:', err);
    res.status(500).json({ message: 'Server error deploying lane node' });
  }
};

exports.deleteLane = async (req, res) => {
  const { id } = req.params;

  try {
    // 1. Retrieve lane details
    const [lanes] = await pool.query('SELECT * FROM toll_lanes WHERE id = ?', [id]);
    if (lanes.length === 0) {
      return res.status(404).json({ message: 'Lane Node not found on the active grid.' });
    }
    const targetLane = lanes[0];

    // 2. Safety Check: Prevent deleting the last remaining lane
    const [countResult] = await pool.query('SELECT COUNT(*) as total FROM toll_lanes');
    if (countResult[0].total <= 1) {
      return res.status(403).json({
        message: 'CRITICAL SYSTEM DENIAL: At least one active lane must remain online to prevent command center blackout.'
      });
    }

    // 3. Safety Check: Prevent deleting designated emergency or protected lanes (Lanes 1 and 4)
    if (targetLane.lane_number === 1 || targetLane.lane_number === 4) {
      return res.status(403).json({
        message: `ACCESS DENIED: Lane Node ${targetLane.lane_number} is designated as a protected emergency/automated priority corridor.`
      });
    }

    // 4. Delete the lane
    await pool.query('DELETE FROM toll_lanes WHERE id = ?', [id]);

    res.json({
      message: `Lane Node ${targetLane.lane_number} decommissioned and deleted successfully.`
    });
  } catch (err) {
    console.error('Error deleting lane:', err);
    res.status(500).json({ message: 'Server error decommissioning lane node' });
  }
};

