const router = require('express').Router();
const auth = require('../middleware/auth');
const {
  getVehicleEntries,
  createVehicleEntry,
  getVehicleHistory,
  updateEntryStatus
} = require('../controllers/vehicleEntryController');

router.get('/', auth, getVehicleEntries);
router.post('/', auth, createVehicleEntry);
router.get('/history/:vehicle_id', auth, getVehicleHistory);
router.put('/:id/status', auth, updateEntryStatus);

module.exports = router;
