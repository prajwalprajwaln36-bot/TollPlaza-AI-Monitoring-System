const router = require('express').Router();
const auth = require('../middleware/auth');
const {
  getSnapshots,
  uploadSnapshot,
  getVehicleSnapshots,
  getCameraSnapshots
} = require('../controllers/snapshotController');

router.get('/', auth, getSnapshots);
router.post('/', auth, uploadSnapshot);
router.get('/vehicle/:vehicle_id', auth, getVehicleSnapshots);
router.get('/camera/:camera_id', auth, getCameraSnapshots);

module.exports = router;
