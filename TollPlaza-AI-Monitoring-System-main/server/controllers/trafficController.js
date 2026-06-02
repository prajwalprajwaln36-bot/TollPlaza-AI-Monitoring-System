const pool = require('../config/db');

exports.getPredictions = async (req, res) => {
  try {
    const [predictions] = await pool.query(`
      SELECT tp.*, tl.lane_number
      FROM traffic_predictions tp
      JOIN toll_lanes tl ON tp.lane_id = tl.id
      ORDER BY tp.predicted_time ASC
    `);
    res.json(predictions);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.generatePrediction = async (req, res) => {
  const { lane_id } = req.body;
  try {
    const flows = ['low', 'medium', 'high', 'jammed'];
    const predictedFlow = flows[Math.floor(Math.random() * flows.length)];
    const confidence = (Math.random() * 30 + 70).toFixed(2);

    await pool.query(
      'INSERT INTO traffic_predictions (lane_id, predicted_flow, confidence_score, predicted_time) VALUES (?, ?, ?, DATE_ADD(NOW(), INTERVAL 1 HOUR))',
      [lane_id, predictedFlow, confidence]
    );

    // Update lane's current prediction
    await pool.query(
      'UPDATE toll_lanes SET prediction_score = ?, traffic_flow = ? WHERE id = ?',
      [confidence, predictedFlow, lane_id]
    );

    res.status(201).json({ message: 'Prediction generated', predictedFlow, confidence });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.getTrafficAnalytics = async (req, res) => {
  try {
    const [hourlyFlow] = await pool.query(`
      SELECT HOUR(transaction_time) as hour, COUNT(*) as count
      FROM transactions
      WHERE DATE(transaction_time) = CURDATE()
      GROUP BY HOUR(transaction_time)
      ORDER BY hour
    `);

    const [laneFlow] = await pool.query(`
      SELECT tl.lane_number, COUNT(t.id) as count
      FROM toll_lanes tl
      LEFT JOIN transactions t ON tl.id = t.toll_lane_id AND DATE(t.transaction_time) = CURDATE()
      GROUP BY tl.id
    `);

    res.json({ hourlyFlow, laneFlow });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};
