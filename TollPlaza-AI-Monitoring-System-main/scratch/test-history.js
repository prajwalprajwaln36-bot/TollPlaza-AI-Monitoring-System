require('dotenv').config();
const pool = require('../server/config/db');

async function test() {
  try {
    const vehicle_id = 1; // KA01AB1234 from vehicles table
    console.log('Testing recharge history query with vehicle_id =', vehicle_id);

    // Get recharges
    const [recharges] = await pool.query(`
      SELECT 
        'recharge' AS type,
        wr.id,
        wr.amount,
        wr.payment_method,
        wr.transaction_id,
        wr.recharge_time
      FROM wallet_recharges wr
      JOIN fastag_wallet fw ON wr.wallet_id = fw.id
      WHERE fw.vehicle_id = ?
    `, [vehicle_id]);

    console.log('Recharges found:', recharges);

    // Get toll deductions
    const [deductions] = await pool.query(`
      SELECT 
        'deduction' AS type,
        t.id,
        t.amount,
        t.payment_method,
        CONCAT('TXN-', LPAD(t.id, 6, '0')) AS transaction_id,
        t.transaction_time AS recharge_time
      FROM transactions t
      WHERE t.vehicle_id = ? AND t.payment_method = 'fast_tag'
    `, [vehicle_id]);

    console.log('Deductions found:', deductions);

    // Merge and sort
    const combined = [...recharges, ...deductions].sort((a, b) => {
      return new Date(b.recharge_time) - new Date(a.recharge_time);
    });

    console.log('Combined:', combined);
    process.exit(0);
  } catch (err) {
    console.error('Error running queries:', err);
    process.exit(1);
  }
}

test();
