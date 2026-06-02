const pool = require('../config/db');

// Get all vehicle entries
exports.getVehicleEntries = async (req, res) => {
  try {
    const [entries] = await pool.query(`
      SELECT ve.*, v.vehicle_number, v.vehicle_type, v.owner_name, tl.lane_number
      FROM vehicle_entries ve
      JOIN vehicles v ON ve.vehicle_id = v.id
      JOIN toll_lanes tl ON ve.lane_id = tl.id
      ORDER BY ve.entry_time DESC
    `);
    res.json(entries);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// Create new vehicle entry with validation
exports.createVehicleEntry = async (req, res) => {
  const { vehicle_id, lane_id } = req.body;
  const processed_by = req.user?.id;

  try {
    // Check if vehicle exists
    const [vehicles] = await pool.query('SELECT * FROM vehicles WHERE id = ?', [vehicle_id]);
    if (vehicles.length === 0) {
      return res.status(404).json({ message: 'Vehicle not found' });
    }

    const vehicle = vehicles[0];
    const validationResult = {
      vehicle_valid: true,
      fastag_valid: false,
      blacklist_check: false,
      ban_check: false,
      pass_check: false,
      duplicate_check: false
    };

    // Check 1: Blacklist validation
    const [blacklist] = await pool.query(
      'SELECT * FROM blacklist_vehicles WHERE vehicle_id = ? AND is_active = TRUE',
      [vehicle_id]
    );
    validationResult.blacklist_check = blacklist.length === 0;

    if (blacklist.length > 0) {
      // Create alert for blacklisted vehicle
      await pool.query(
        'INSERT INTO alerts (alert_type, vehicle_id, lane_id, description, severity) VALUES (?, ?, ?, ?, ?)',
        ['blacklist_entry', vehicle_id, lane_id, `Blacklisted vehicle ${vehicle.vehicle_number} attempted entry: ${blacklist[0].reason}`, 'critical']
      );

      await pool.query(
        'INSERT INTO vehicle_entries (vehicle_id, lane_id, entry_status, validation_result, processed_by) VALUES (?, ?, ?, ?, ?)',
        [vehicle_id, lane_id, 'blacklisted', JSON.stringify(validationResult), processed_by]
      );

      return res.status(403).json({ message: 'Vehicle is blacklisted', reason: blacklist[0].reason, entry_status: 'blacklisted' });
    }

    // Check 2: Ban validation
    const [bans] = await pool.query(
      'SELECT * FROM vehicle_bans WHERE vehicle_id = ? AND is_active = TRUE AND ban_end > NOW()',
      [vehicle_id]
    );
    validationResult.ban_check = bans.length === 0;

    if (bans.length > 0) {
      await pool.query(
        'INSERT INTO vehicle_entries (vehicle_id, lane_id, entry_status, validation_result, processed_by) VALUES (?, ?, ?, ?, ?)',
        [vehicle_id, lane_id, 'banned', JSON.stringify(validationResult), processed_by]
      );

      return res.status(403).json({ message: 'Vehicle is temporarily banned', reason: bans[0].ban_reason, ban_end: bans[0].ban_end, entry_status: 'banned' });
    }

    // Check 3: Duplicate entry prevention (within last 5 minutes)
    const [recentEntries] = await pool.query(
      'SELECT * FROM vehicle_entries WHERE vehicle_id = ? AND entry_time > DATE_SUB(NOW(), INTERVAL 5 MINUTE) AND entry_status = "approved"',
      [vehicle_id]
    );
    validationResult.duplicate_check = recentEntries.length === 0;

    if (recentEntries.length > 0) {
      await pool.query(
        'INSERT INTO vehicle_entries (vehicle_id, lane_id, entry_status, validation_result, is_duplicate, processed_by) VALUES (?, ?, ?, ?, ?, ?)',
        [vehicle_id, lane_id, 'denied', JSON.stringify(validationResult), true, processed_by]
      );

      // Create duplicate entry alert
      await pool.query(
        'INSERT INTO alerts (alert_type, vehicle_id, lane_id, description, severity) VALUES (?, ?, ?, ?, ?)',
        ['duplicate_entry', vehicle_id, lane_id, `Duplicate entry attempt for ${vehicle.vehicle_number}`, 'medium']
      );

      return res.status(400).json({ message: 'Duplicate entry detected', entry_status: 'denied' });
    }

    // Check 4: FastTag balance validation
    const [wallet] = await pool.query('SELECT * FROM fastag_wallet WHERE vehicle_id = ?', [vehicle_id]);
    validationResult.fastag_valid = wallet.length > 0 && wallet[0].balance >= 50; // Minimum balance check

    // Check 5: Pass validation
    const [passes] = await pool.query(
      'SELECT * FROM toll_passes WHERE vehicle_id = ? AND is_active = TRUE AND valid_until > NOW()',
      [vehicle_id]
    );
    validationResult.pass_check = passes.length > 0;

    // If all checks pass, approve entry
    const [result] = await pool.query(
      'INSERT INTO vehicle_entries (vehicle_id, lane_id, entry_status, validation_result, processed_by) VALUES (?, ?, ?, ?, ?)',
      [vehicle_id, lane_id, 'approved', JSON.stringify(validationResult), processed_by]
    );

    // Update lane vehicle count
    await pool.query('UPDATE toll_lanes SET vehicle_count = vehicle_count + 1 WHERE id = ?', [lane_id]);

    res.status(201).json({
      message: 'Vehicle entry approved',
      entry_id: result.insertId,
      entry_status: 'approved',
      validation: validationResult
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// Get vehicle entry history
exports.getVehicleHistory = async (req, res) => {
  const { vehicle_id } = req.params;
  try {
    const [history] = await pool.query(`
      SELECT ve.*, tl.lane_number
      FROM vehicle_entries ve
      JOIN toll_lanes tl ON ve.lane_id = tl.id
      WHERE ve.vehicle_id = ?
      ORDER BY ve.entry_time DESC
    `, [vehicle_id]);
    res.json(history);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// Update entry status (approve/deny)
exports.updateEntryStatus = async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;
  const processed_by = req.user?.id;

  try {
    await pool.query(
      'UPDATE vehicle_entries SET entry_status = ?, processed_by = ? WHERE id = ?',
      [status, processed_by, id]
    );
    res.json({ message: `Entry ${status} successfully` });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};
