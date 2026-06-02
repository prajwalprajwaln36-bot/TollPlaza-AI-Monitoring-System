const pool = require('../config/db');

// Smart toll fee calculation with dynamic pricing
const calculateTollFee = async (vehicle_id, lane_id) => {


  try {
    // Get vehicle details
    const [vehicles] = await pool.query('SELECT * FROM vehicles WHERE id = ?', [vehicle_id]);
    if (vehicles.length === 0) throw new Error('Vehicle not found');

    const vehicle = vehicles[0];

    // Check if emergency vehicle
    if (vehicle.is_emergency) {
      return { base_fee: 0, discount: 0, final_fee: 0, is_emergency: true };
    }

    // Get applicable toll fee rule
    const [rules] = await pool.query(
      'SELECT * FROM toll_fee_rules WHERE vehicle_type = ? AND is_active = TRUE ORDER BY effective_from DESC LIMIT 1',
      [vehicle.vehicle_type]
    );

    let baseFee = 50; // Default
    if (rules.length > 0) {
      baseFee = rules[0].base_fee;
    } else {
      // Requested Pricing
      switch(vehicle.vehicle_type) {
        case 'bike': baseFee = 30; break;
        case 'car': baseFee = 80; break;
        case 'truck': baseFee = 180; break;
        case 'bus': baseFee = 150; break;
        default: baseFee = 50;
      }
    }

    let finalFee = baseFee;
    let discount = 0;

    // Check for valid pass (free passage)
    const [passes] = await pool.query(
      'SELECT * FROM toll_passes WHERE vehicle_id = ? AND is_active = TRUE AND valid_until > NOW()',
      [vehicle_id]
    );

    if (passes.length > 0) {
      return { base_fee: baseFee, discount: baseFee, final_fee: 0, pass_type: passes[0].pass_type };
    }

    // Apply dynamic pricing based on time
    const now = new Date();
    const hour = now.getHours();
    const day = now.getDay(); // 0 = Sunday, 6 = Saturday

    // Peak hours: 7-10 AM, 5-8 PM
    if ((hour >= 7 && hour <= 10) || (hour >= 17 && hour <= 20)) {
      finalFee *= 1.5; // Peak hour multiplier
    }

    // Night time discount: 11 PM - 5 AM
    if (hour >= 23 || hour <= 5) {
      finalFee *= 0.8; // Night discount
    }

    // Weekend multiplier
    if (day === 0 || day === 6) {
      finalFee *= 1.25;
    }

    // Check lane congestion for dynamic pricing
    if (lane_id) {
      const [lane] = await pool.query('SELECT traffic_flow FROM toll_lanes WHERE id = ?', [lane_id]);
      if (lane.length > 0) {
        switch(lane[0].traffic_flow) {
          case 'high': finalFee *= 1.2; break;
          case 'jammed': finalFee *= 1.5; break;
        }
      }
    }

    // VIP discount (if vehicle has VIP pass in the past)
    const [vipPasses] = await pool.query(
      'SELECT * FROM toll_passes WHERE vehicle_id = ? AND pass_type = "vip"',
      [vehicle_id]
    );
    if (vipPasses.length > 0) {
      discount = finalFee * 0.25; // 25% VIP discount
      finalFee -= discount;
    }

    return {
      base_fee: baseFee,
      discount: Math.round(discount * 100) / 100,
      final_fee: Math.round(finalFee * 100) / 100,
      vehicle_type: vehicle.vehicle_type
    };

  } catch (err) {
    console.error('Fee calculation error:', err);
    return { base_fee: 50, discount: 0, final_fee: 50 };
  }
};

exports.calculateTollFee = calculateTollFee;

exports.getTransactions = async (req, res) => {
  try {
    let query = `
      SELECT t.*, v.vehicle_number, v.vehicle_type, l.lane_number
      FROM transactions t
      JOIN vehicles v ON t.vehicle_id = v.id
      JOIN toll_lanes l ON t.toll_lane_id = l.id
    `;
    const params = [];
    const role = req.user && req.user.role ? req.user.role.toUpperCase() : '';
    if (role !== 'ADMIN' && role !== 'OPERATOR' && role !== 'ADMIN_USER') {
      query += ` WHERE v.owner_name = ?`;
      params.push(req.user.username);
    }
    query += ` ORDER BY t.transaction_time DESC`;

    const [transactions] = await pool.query(query, params);
    res.json(transactions);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.addTransaction = async (req, res) => {
  let { vehicle_id, toll_lane_id, payment_method } = req.body;

  try {
    let plateNumber = vehicle_id;

    // Support lookup by Plate Number if ID is not a number
    if (isNaN(vehicle_id)) {
      const [v] = await pool.query('SELECT id FROM vehicles WHERE vehicle_number = ?', [vehicle_id]);
      if (v.length > 0) {
        vehicle_id = v[0].id;
      } else {
        // AUTO-ONBOARD: Create vehicle on-the-fly if scanned but not found
        const [newV] = await pool.query(
          'INSERT IGNORE INTO vehicles (vehicle_number, vehicle_type, owner_name) VALUES (?, ?, ?)',
          [plateNumber, 'car', 'QR Auto-Guest']
        );

        
        if (newV.insertId) {
          vehicle_id = newV.insertId;
          // Initialize wallet for the new guest
          await pool.query('INSERT IGNORE INTO fastag_wallet (vehicle_id, balance) VALUES (?, ?)', [vehicle_id, 1000]);
        } else {
           const [reV] = await pool.query('SELECT id FROM vehicles WHERE vehicle_number = ?', [plateNumber]);
           vehicle_id = reV[0].id;
        }
      }
    } else {
      // If vehicle_id is a number, get its plate for the security check
      const [v] = await pool.query('SELECT vehicle_number FROM vehicles WHERE id = ?', [vehicle_id]);
      if (v.length > 0) plateNumber = v[0].vehicle_number;
    }

    // 1. Check if vehicle is blacklisted (SECURITY & BLOCKLIST CONTROL)
    const [blacklist] = await pool.query(
      "SELECT * FROM blocked_vehicles WHERE vehicle_number = ? AND status = 'blocked'", 
      [plateNumber] 
    );


    if (blacklist.length > 0) {
      // Create Security Notification
      await pool.query(
        "INSERT INTO notifications (title, message, type) VALUES (?, ?, ?)",
        ['CRITICAL THREAT', `Blocked vehicle ${vehicle_id} attempted entry at Lane ${toll_lane_id}. ACCESS DENIED.`, 'danger']
      );
      return res.status(403).json({ 
        message: 'BLACKLISTED VEHICLE DETECTED', 
        blacklisted: true,
        reason: blacklist[0].reason,
        severity: blacklist[0].severity 
      });
    }


    // 2. Calculate smart toll fee
    const feeCalc = await calculateTollFee(vehicle_id, toll_lane_id);
    const amount = feeCalc.final_fee;
    const baseAmount = feeCalc.base_fee;
    const discountAmount = feeCalc.discount;

    // 3. Balance Verification (ONLY for FastTag/Cloud Wallet)
    if (!feeCalc.is_emergency && amount > 0 && payment_method === 'fast_tag') {
      const [wallet] = await pool.query('SELECT balance FROM fastag_wallet WHERE vehicle_id = ?', [vehicle_id]);
      if (wallet.length === 0 || wallet[0].balance < amount) {
        return res.status(402).json({ 
          message: 'Insufficient FastTag balance!', 
          balance: wallet[0]?.balance || 0,
          required: amount 
        });
      }

      // Deduct balance
      await pool.query('UPDATE fastag_wallet SET balance = balance - ? WHERE vehicle_id = ?', [amount, vehicle_id]);
    }


    // 4. Create Transaction
    let paymentStatus = 'paid';
    let isEmergencyPass = false;
    let { cash_received, cash_returned, transaction_reference } = req.body;

    if (feeCalc.is_emergency) {
      paymentStatus = 'auto_pass';
      isEmergencyPass = true;
    }

    const [result] = await pool.query(
      'INSERT INTO transactions (vehicle_id, toll_lane_id, amount, base_amount, discount_amount, payment_method, payment_status, is_emergency_pass, cash_received, cash_returned, transaction_reference) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [
        vehicle_id, 
        toll_lane_id, 
        amount, 
        baseAmount, 
        discountAmount, 
        payment_method || 'qr_code', 
        paymentStatus, 
        isEmergencyPass,
        cash_received || 0,
        cash_returned || 0,
        transaction_reference || null
      ]
    );

    // Update lane vehicle count
    await pool.query('UPDATE toll_lanes SET vehicle_count = vehicle_count + 1 WHERE id = ?', [toll_lane_id]);

    // Create receipt
    const receiptNumber = `RCP-${Date.now()}-${result.insertId}`;
    const qrData = JSON.stringify({
      txn_id: result.insertId,
      vehicle_id: vehicle_id,
      amount: amount,
      time: new Date().toISOString()
    });

    await pool.query(
      'INSERT INTO receipts (transaction_id, receipt_number, qr_code_data) VALUES (?, ?, ?)',
      [result.insertId, receiptNumber, qrData]
    );

    res.status(201).json({
      message: 'Transaction successful',
      transaction_id: result.insertId,
      amount: amount,
      receipt_number: receiptNumber,
      barrier_open: true
    });

  } catch (err) {
    console.error('Toll Transaction Error:', err);
    res.status(500).json({ message: `System Error: ${err.sqlMessage || err.message}` });
  }
};

exports.getRevenueReport = async (req, res) => {
  try {
    const [total] = await pool.query('SELECT SUM(amount) as total FROM transactions WHERE payment_status = "paid"');
    const [daily] = await pool.query(`
      SELECT DATE(transaction_time) as date, SUM(amount) as total
      FROM transactions WHERE payment_status = "paid" GROUP BY DATE(transaction_time)
    `);
    const [byType] = await pool.query(`
      SELECT v.vehicle_type, SUM(t.amount) as total
      FROM transactions t JOIN vehicles v ON t.vehicle_id = v.id
      WHERE t.payment_status = "paid" GROUP BY v.vehicle_type
    `);
    const [byMethod] = await pool.query(`
      SELECT payment_method, SUM(amount) as total, COUNT(*) as count
      FROM transactions WHERE payment_status = "paid" GROUP BY payment_method
    `);
    res.json({ totalRevenue: total[0].total || 0, daily, byType, byMethod });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.clearAllTransactions = async (req, res) => {
  try {
    await pool.query('DELETE FROM receipts');
    await pool.query('DELETE FROM transactions');
    await pool.query('UPDATE toll_lanes SET vehicle_count = 0');
    res.json({ message: 'All transaction records cleared successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to clear transactions' });
  }
};

exports.deleteBulkTransactions = async (req, res) => {
  const { ids } = req.body;
  if (!ids || !ids.length) return res.status(400).json({ message: 'No IDs provided' });
  
  try {
    await pool.query('DELETE FROM receipts WHERE transaction_id IN (?)', [ids]);
    await pool.query('DELETE FROM transactions WHERE id IN (?)', [ids]);
    res.json({ message: `${ids.length} records deleted` });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Bulk delete failed' });
  }
};

exports.getTransactionHistoryByVehicle = async (req, res) => {
  const { vehicleId } = req.params;
  try {
    // 1. Resolve vehicle details first (by ID or Plate number)
    const [vehicles] = await pool.query(
      'SELECT * FROM vehicles WHERE id = ? OR vehicle_number = ?',
      [vehicleId, vehicleId]
    );

    if (vehicles.length === 0) {
      return res.status(404).json({ message: 'Vehicle not found' });
    }
    const vehicle = vehicles[0];

    // 2. Fetch unified transaction logs with remaining balance and details
    const [transactions] = await pool.query(`
      SELECT 
        t.id,
        t.vehicle_id,
        t.toll_lane_id,
        t.amount,
        t.base_amount,
        t.discount_amount,
        t.penalty_amount,
        t.payment_method,
        t.payment_status,
        t.is_emergency_pass,
        t.transaction_reference,
        t.transaction_time,
        v.vehicle_number,
        v.vehicle_type,
        v.owner_name,
        l.lane_number,
        COALESCE(w.balance, 0.00) AS remaining_balance,
        (SELECT COUNT(*) FROM alerts a WHERE a.vehicle_id = v.id AND a.status = 'active') AS active_alerts_count
      FROM transactions t
      JOIN vehicles v ON t.vehicle_id = v.id
      JOIN toll_lanes l ON t.toll_lane_id = l.id
      LEFT JOIN fastag_wallet w ON w.vehicle_id = v.id
      WHERE t.vehicle_id = ?
      ORDER BY t.transaction_time DESC
    `, [vehicle.id]);

    // 3. Enhance transaction logs with realistic cyberpunk telemetry overlays
    const enhancedTransactions = transactions.map((tx, idx) => {
      const laneNum = tx.lane_number;
      
      // Determine AI Threat level
      let aiFraudStatus = 'SECURE';
      let aiFraudScore = 98;
      
      if (tx.active_alerts_count > 0) {
        aiFraudStatus = 'HIGH RISK';
        aiFraudScore = 42; // Low security score
      } else if (tx.amount > 150) {
        // High amount triggers deep AI audit (low fraud probability, but audit is high)
        aiFraudStatus = 'AUDITED';
        aiFraudScore = 94;
      }

      return {
        ...tx,
        transaction_id: `TXN-${String(tx.id).padStart(6, '0')}`,
        entry_details: `North Plaza - Lane ${laneNum} Approach`,
        exit_details: `South Exit Corridor (Auto Barriered)`,
        remaining_balance: Number(tx.remaining_balance).toFixed(2),
        ai_fraud_status: aiFraudStatus,
        ai_fraud_score: aiFraudScore
      };
    });

    res.json(enhancedTransactions);
  } catch (err) {
    console.error('Error fetching vehicle transaction history:', err);
    res.status(500).json({ message: 'Server error retrieving transaction logs' });
  }
};


