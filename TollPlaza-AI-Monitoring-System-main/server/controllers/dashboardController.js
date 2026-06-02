const pool = require('../config/db');

exports.getStats = async (req, res) => {
  try {
    const [totalRevenue] = await pool.query('SELECT SUM(amount) as total FROM transactions WHERE payment_status = "paid"');
    const [vehicleCount] = await pool.query('SELECT COUNT(*) as count FROM vehicles');
    const [activeLanes] = await pool.query('SELECT COUNT(*) as count FROM toll_lanes WHERE status = "open"');
    const [dailyTransactions] = await pool.query('SELECT COUNT(*) as count FROM transactions WHERE DATE(transaction_time) = CURDATE()');
    const [laneStatus] = await pool.query('SELECT lane_number, status, vehicle_count FROM toll_lanes');
    const [vehicleTypes] = await pool.query('SELECT vehicle_type, COUNT(*) as count FROM vehicles GROUP BY vehicle_type');

    res.json({
      totalRevenue: totalRevenue[0].total || 0,
      vehicleCount: vehicleCount[0].count,
      activeLanes: activeLanes[0].count,
      dailyTransactions: dailyTransactions[0].count,
      laneStatus,
      vehicleTypes
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};
