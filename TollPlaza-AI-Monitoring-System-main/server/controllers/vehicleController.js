const pool = require('../config/db');

exports.getVehicles = async (req, res) => {
  try {
    const [vehicles] = await pool.query('SELECT * FROM vehicles');
    res.json(vehicles);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.addVehicle = async (req, res) => {
  const { vehicle_number, vehicle_type, owner_name, rfid_tag, phone_number, address, is_emergency } = req.body;
  try {
    let resultId;
    try {
      // Try full insert with new fields
      const [result] = await pool.query(
        'INSERT INTO vehicles (vehicle_number, vehicle_type, owner_name, rfid_tag, phone_number, address, is_emergency) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [vehicle_number, vehicle_type, owner_name, rfid_tag, phone_number, address, is_emergency || false]
      );
      resultId = result.insertId;
    } catch (dbErr) {
      // Fallback if columns don't exist yet
      if (dbErr.code === 'ER_BAD_FIELD_ERROR') {
        const [result] = await pool.query(
          'INSERT INTO vehicles (vehicle_number, vehicle_type, owner_name, rfid_tag, is_emergency) VALUES (?, ?, ?, ?, ?)',
          [vehicle_number, vehicle_type, owner_name, rfid_tag, is_emergency || false]
        );
        resultId = result.insertId;
      } else {
        throw dbErr;
      }
    }
    
    // Create wallet for new vehicle (ignore error if exists)
    try {
      await pool.query('INSERT INTO fastag_wallet (vehicle_id, balance) VALUES (?, ?)', [resultId, 0]);
    } catch (e) {}

    res.status(201).json({ message: 'Vehicle added successfully', id: resultId });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.updateVehicle = async (req, res) => {
  const { id } = req.params;
  const { vehicle_number, vehicle_type, owner_name, rfid_tag, phone_number, address, is_emergency } = req.body;
  try {
    await pool.query(
      'UPDATE vehicles SET vehicle_number = ?, vehicle_type = ?, owner_name = ?, rfid_tag = ?, phone_number = ?, address = ?, is_emergency = ? WHERE id = ?',
      [vehicle_number, vehicle_type, owner_name, rfid_tag, phone_number, address, is_emergency, id]
    );
    res.json({ message: 'Vehicle updated successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.deleteVehicle = async (req, res) => {
  const { id } = req.params;
  try {
    await pool.query('DELETE FROM vehicles WHERE id = ?', [id]);
    res.json({ message: 'Vehicle deleted successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.searchVehicle = async (req, res) => {
  const { q } = req.query;
  try {
    const [vehicles] = await pool.query(
      'SELECT * FROM vehicles WHERE vehicle_number LIKE ? OR owner_name LIKE ?',
      [`%${q}%`, `%${q}%`]
    );
    res.json(vehicles);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};
