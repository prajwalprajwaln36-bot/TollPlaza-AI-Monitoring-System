const pool = require('../config/db');
const { calculateTollFee } = require('./transactionController');

const STATE_CODES = {
  KA: 'Karnataka', MH: 'Maharashtra', DL: 'Delhi', TN: 'Tamil Nadu',
  GA: 'Goa', KL: 'Kerala', AP: 'Andhra Pradesh', TS: 'Telangana', GJ: 'Gujarat'
};

const MODEL_BY_TYPE = {
  bike: ['Hero Splendor', 'Royal Enfield Classic', 'Honda Activa'],
  car: ['Hyundai Creta', 'Maruti Swift', 'Tata Nexon', 'Honda City'],
  truck: ['Tata Prima', 'Ashok Leyland Boss', 'Mahindra Blazo'],
  bus: ['Volvo B7R', 'Tata Starbus', 'Ashok Leyland Viking'],
  emergency: ['Force Traveller Ambulance', 'Fire Rescue Unit', 'Police Interceptor']
};

const INDIAN_PLATE_REGEX = /^[A-Z]{2}[0-9]{1,2}[A-Z]{1,3}[0-9]{1,4}$/;

const normalizePlate = (plate = '') => plate.toUpperCase().replace(/[^A-Z0-9]/g, '');

const generateIndianPlate = () => {
  const states = Object.keys(STATE_CODES);
  const state = states[Math.floor(Math.random() * states.length)];
  const district = String(Math.floor(Math.random() * 20) + 1).padStart(2, '0');
  const seriesLen = Math.random() > 0.35 ? 2 : 1;
  let series = '';
  for (let i = 0; i < seriesLen; i += 1) {
    series += String.fromCharCode(65 + Math.floor(Math.random() * 26));
  }
  const number = String(Math.floor(Math.random() * 9999) + 1).padStart(4, '0');
  return `${state}${district}${series}${number}`;
};

const mutatePlate = (plate) => {
  const chars = plate.split('');
  const idx = Math.floor(Math.random() * chars.length);
  if (/\d/.test(chars[idx])) {
    chars[idx] = String((parseInt(chars[idx], 10) + 1 + Math.floor(Math.random() * 8)) % 10);
  } else {
    chars[idx] = String.fromCharCode(65 + Math.floor(Math.random() * 26));
  }
  return chars.join('');
};

const pickModel = (vehicleType) => {
  const models = MODEL_BY_TYPE[vehicleType] || MODEL_BY_TYPE.car;
  return models[Math.floor(Math.random() * models.length)];
};

const calculateConfidence = (matchStatus, { exactMatch = false, typoMatch = false } = {}) => {
  switch (matchStatus) {
    case 'matched':
      return parseFloat((exactMatch ? 93 + Math.random() * 6 : 88 + Math.random() * 8).toFixed(2));
    case 'blacklisted':
      return parseFloat((90 + Math.random() * 8).toFixed(2));
    case 'mismatched':
      return parseFloat((typoMatch ? 72 + Math.random() * 13 : 60 + Math.random() * 15).toFixed(2));
    default:
      return parseFloat((48 + Math.random() * 22).toFixed(2));
  }
};

const buildBoundingBox = () => ({
  x: Math.floor(28 + Math.random() * 18),
  y: Math.floor(52 + Math.random() * 12),
  w: Math.floor(22 + Math.random() * 8),
  h: Math.floor(8 + Math.random() * 4)
});

const chooseDetectionScenario = () => {
  const roll = Math.random();
  if (roll < 0.68) return 'matched';
  if (roll < 0.83) return 'mismatched';
  if (roll < 0.93) return 'unknown';
  return 'blocked';
};

const pickRegisteredPlate = (vehicles, recentPlates) => {
  const fresh = vehicles.filter(v => !recentPlates.has(v.vehicle_number));
  const poolList = fresh.length > 0 ? fresh : vehicles;
  return poolList[Math.floor(Math.random() * poolList.length)].vehicle_number;
};

exports.detectPlate = async (req, res) => {
  const { camera_id, image_data } = req.body;
  const startedAt = Date.now();

  if (!camera_id) {
    return res.status(400).json({ message: 'Camera ID is required', code: 'MISSING_CAMERA' });
  }

  try {
    const [cameras] = await pool.query('SELECT * FROM cameras WHERE camera_id = ?', [camera_id]);
    if (cameras.length === 0) {
      return res.status(404).json({ message: 'Camera not found', code: 'CAMERA_NOT_FOUND' });
    }

    const camera = cameras[0];
    if (camera.status !== 'active') {
      return res.status(503).json({
        message: `Camera ${camera_id} is ${camera.status}. Activate the camera to run ANPR.`,
        code: 'CAMERA_INACTIVE'
      });
    }

    const [registeredVehicles] = await pool.query(`
      SELECT v.id, v.vehicle_number, v.vehicle_type, v.owner_name, v.rfid_tag, v.is_emergency,
             v.phone_number, fw.balance AS wallet_balance
      FROM vehicles v
      LEFT JOIN fastag_wallet fw ON fw.vehicle_id = v.id
    `);

    const [recentLogs] = await pool.query(
      'SELECT detected_plate FROM anpr_logs WHERE camera_id = ? ORDER BY detection_time DESC LIMIT 6',
      [camera.id]
    );
    const recentPlates = new Set(recentLogs.map(row => row.detected_plate));

    const [blockedRows] = await pool.query(
      "SELECT vehicle_number FROM blocked_vehicles WHERE status = 'blocked'"
    );
    const blockedPlates = blockedRows.map(row => row.vehicle_number);

    let detectedPlate;
    let scenario = 'unknown';
    let typoMatch = false;

    const manualPlate = normalizePlate(image_data || '');
    if (manualPlate && INDIAN_PLATE_REGEX.test(manualPlate)) {
      detectedPlate = manualPlate;
      scenario = 'manual';
    } else if (registeredVehicles.length === 0) {
      detectedPlate = generateIndianPlate();
      scenario = 'unknown';
    } else {
      scenario = chooseDetectionScenario();

      if (scenario === 'blocked' && blockedPlates.length > 0) {
        detectedPlate = blockedPlates[Math.floor(Math.random() * blockedPlates.length)];
      } else if (scenario === 'matched') {
        detectedPlate = pickRegisteredPlate(registeredVehicles, recentPlates);
      } else if (scenario === 'mismatched') {
        const sourcePlate = pickRegisteredPlate(registeredVehicles, recentPlates);
        detectedPlate = mutatePlate(sourcePlate);
        typoMatch = true;
        if (detectedPlate === sourcePlate) detectedPlate = mutatePlate(sourcePlate);
      } else {
        do {
          detectedPlate = generateIndianPlate();
        } while (registeredVehicles.some(v => v.vehicle_number === detectedPlate));
      }
    }

    const [vehicles] = await pool.query(`
      SELECT v.*, tr.base_fee as toll_amount, bv.id as blacklist_id, bv.status as block_status,
             fw.balance AS wallet_balance
      FROM vehicles v
      LEFT JOIN toll_fee_rules tr ON v.vehicle_type = tr.vehicle_type AND tr.is_active = TRUE
      LEFT JOIN blocked_vehicles bv ON v.vehicle_number = bv.vehicle_number AND bv.status = 'blocked'
      LEFT JOIN fastag_wallet fw ON fw.vehicle_id = v.id
      WHERE v.vehicle_number = ?
    `, [detectedPlate]);

    const [blockedOnly] = await pool.query(
      "SELECT id FROM blocked_vehicles WHERE vehicle_number = ? AND status = 'blocked'",
      [detectedPlate]
    );

    let matchStatus = 'unknown';
    let exactMatch = false;

    if (vehicles.length > 0) {
      exactMatch = true;
      matchStatus = vehicles[0].block_status === 'blocked' ? 'blacklisted' : 'matched';
    } else if (blockedOnly.length > 0) {
      matchStatus = 'blacklisted';
    } else if (scenario === 'mismatched' || typoMatch) {
      matchStatus = 'mismatched';
    } else if (manualPlate) {
      matchStatus = 'unknown';
    } else {
      matchStatus = 'unknown';
    }

    const confidence = calculateConfidence(matchStatus, { exactMatch, typoMatch });

    const [insertResult] = await pool.query(
      'INSERT INTO anpr_logs (camera_id, vehicle_id, detected_plate, confidence, match_status) VALUES (?, ?, ?, ?, ?)',
      [camera.id, vehicles.length > 0 ? vehicles[0].id : null, detectedPlate, confidence, matchStatus]
    );

    if (matchStatus === 'mismatched' || matchStatus === 'unknown') {
      await pool.query(
        'INSERT INTO notifications (title, message, type) VALUES (?, ?, ?)',
        ['ANPR Alert', `Camera ${camera_id} detected unrecognized plate: ${detectedPlate}`, 'warning']
      );
    }

    if (matchStatus === 'blacklisted') {
      await pool.query(
        'INSERT INTO notifications (title, message, type) VALUES (?, ?, ?)',
        ['Security Alert', `Blocked vehicle ${detectedPlate} detected at ${camera.location}`, 'error']
      );
    }

    let finalTollAmount = vehicles.length > 0 ? vehicles[0].toll_amount : 80;
    if (vehicles.length > 0) {
      const feeData = await calculateTollFee(vehicles[0].id);
      finalTollAmount = feeData.final_fee;
    }

    const region = STATE_CODES[detectedPlate.substring(0, 2)] || 'Unknown Region';
    const detectedModel = vehicles.length > 0
      ? pickModel(vehicles[0].vehicle_type)
      : pickModel(['car', 'bike', 'truck', 'bus'][Math.floor(Math.random() * 4)]);

    const boundingBox = buildBoundingBox();
    const processingMs = Date.now() - startedAt;

    res.json({
      detected_plate: detectedPlate,
      confidence,
      match_status: matchStatus,
      region,
      model: detectedModel,
      boundingBox,
      ocr_image_url: `PROCEDURAL_OCR_${detectedPlate}_${Date.now()}`,
      vehicle: vehicles.length > 0 ? { ...vehicles[0], toll_amount: finalTollAmount } : null,
      camera: {
        camera_id: camera.camera_id,
        location: camera.location,
        camera_type: camera.camera_type
      },
      detection_id: insertResult.insertId,
      detection_time: new Date().toISOString(),
      processing_ms: processingMs,
      ocr_engine: 'Sentinel-OCR v2.4',
      plate_format_valid: INDIAN_PLATE_REGEX.test(detectedPlate)
    });
  } catch (err) {
    console.error('[ANPR] Detection error:', err);
    res.status(500).json({ message: 'Plate detection failed. Please retry.', code: 'DETECTION_FAILED' });
  }
};

exports.getLogs = async (req, res) => {
  try {
    const [logs] = await pool.query(`
      SELECT a.*, c.camera_id, v.vehicle_number
      FROM anpr_logs a
      LEFT JOIN cameras c ON a.camera_id = c.id
      LEFT JOIN vehicles v ON a.vehicle_id = v.id
      ORDER BY a.detection_time DESC LIMIT 100
    `);
    res.json(logs);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.clearAllLogs = async (req, res) => {
  try {
    await pool.query('DELETE FROM anpr_logs');
    res.json({ message: 'All detection logs cleared' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to clear logs' });
  }
};

exports.deleteBulkLogs = async (req, res) => {
  const { ids } = req.body;
  if (!ids || !ids.length) return res.status(400).json({ message: 'No IDs provided' });
  try {
    await pool.query('DELETE FROM anpr_logs WHERE id IN (?)', [ids]);
    res.json({ message: `${ids.length} records deleted` });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Bulk delete failed' });
  }
};
