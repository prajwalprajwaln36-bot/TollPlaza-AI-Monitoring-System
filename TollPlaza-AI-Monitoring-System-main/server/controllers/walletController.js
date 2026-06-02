const pool = require('../config/db');

// Get all wallets with vehicle info
exports.getAllWallets = async (req, res) => {
  try {
    let query = `
      SELECT fw.*, v.vehicle_number, v.vehicle_type, v.owner_name
      FROM fastag_wallet fw
      JOIN vehicles v ON fw.vehicle_id = v.id
    `;
    const params = [];
    const role = req.user && req.user.role ? req.user.role.toUpperCase() : '';
    if (role !== 'ADMIN' && role !== 'OPERATOR') {
      query += ` WHERE v.owner_name = ?`;
      params.push(req.user.username);
    }
    query += ` ORDER BY fw.balance ASC`;
    const [wallets] = await pool.query(query, params);
    res.json(wallets);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// Get wallet balance
exports.getWallet = async (req, res) => {
  const { vehicle_id } = req.query;
  try {
    const [wallet] = await pool.query('SELECT * FROM fastag_wallet WHERE vehicle_id = ?', [vehicle_id]);
    if (wallet.length === 0) {
      return res.status(404).json({ message: 'Wallet not found' });
    }
    res.json(wallet[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// Recharge wallet
exports.rechargeWallet = async (req, res) => {
  const { vehicle_id, amount, payment_method } = req.body;
  try {
    let walletId;
    const [existing] = await pool.query('SELECT id, balance FROM fastag_wallet WHERE vehicle_id = ?', [vehicle_id]);
    
    if (existing.length === 0) {
      const [result] = await pool.query(
        'INSERT INTO fastag_wallet (vehicle_id, balance, last_recharge) VALUES (?, ?, NOW())',
        [vehicle_id, amount]
      );
      walletId = result.insertId;
    } else {
      walletId = existing[0].id;
      await pool.query(
        'UPDATE fastag_wallet SET balance = balance + ?, last_recharge = NOW(), updated_at = NOW() WHERE id = ?',
        [amount, walletId]
      );
    }

    // Log recharge history
    await pool.query(
      'INSERT INTO wallet_recharges (wallet_id, amount, payment_method, transaction_id) VALUES (?, ?, ?, ?)',
      [walletId, amount, payment_method || 'manual', `RECH-${Date.now()}`]
    );

    const [updated] = await pool.query('SELECT * FROM fastag_wallet WHERE id = ?', [walletId]);
    res.json({ message: 'Wallet recharged successfully', balance: updated[0].balance, wallet: updated[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// Get recharge history
exports.getRechargeHistory = async (req, res) => {
  const { vehicle_id } = req.params;
  try {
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

    // Merge and sort by recharge_time descending
    const combined = [...recharges, ...deductions].sort((a, b) => {
      return new Date(b.recharge_time) - new Date(a.recharge_time);
    });

    res.json(combined);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// Deduct toll amount
// ... existing code ...
exports.deductToll = async (req, res) => {
  const { vehicle_id, amount } = req.body;
  try {
    const [wallet] = await pool.query('SELECT * FROM fastag_wallet WHERE vehicle_id = ?', [vehicle_id]);

    if (wallet.length === 0 || wallet[0].balance < amount) {
      return res.status(400).json({ message: 'Insufficient balance', balance: wallet[0]?.balance || 0 });
    }

    await pool.query(
      'UPDATE fastag_wallet SET balance = balance - ?, updated_at = NOW() WHERE vehicle_id = ?',
      [amount, vehicle_id]
    );

    const [updated] = await pool.query('SELECT * FROM fastag_wallet WHERE vehicle_id = ?', [vehicle_id]);
    res.json({ message: 'Toll deducted successfully', balance: updated[0].balance });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// Get low balance alerts
exports.getLowBalanceAlerts = async (req, res) => {
  try {
    const [alerts] = await pool.query(`
      SELECT fw.*, v.vehicle_number, v.vehicle_type
      FROM fastag_wallet fw
      JOIN vehicles v ON fw.vehicle_id = v.id
      WHERE fw.balance <= fw.low_balance_threshold
      ORDER BY fw.balance ASC
    `);
    res.json(alerts);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// Toggle auto-recharge
exports.toggleAutoRecharge = async (req, res) => {
  const { vehicle_id } = req.body;
  try {
    await pool.query(
      'UPDATE fastag_wallet SET auto_recharge = NOT auto_recharge WHERE vehicle_id = ?',
      [vehicle_id]
    );
    res.json({ message: 'Auto-recharge setting updated' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};
