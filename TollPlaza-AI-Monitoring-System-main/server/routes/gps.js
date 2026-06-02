const router = require('express').Router();
const auth = require('../middleware/auth');
const {
  updateLocation,
  getVehicleLocation,
  getActiveVehicles,
  getRouteHistory
} = require('../controllers/gpsController');

router.post('/update', auth, updateLocation);
router.get('/vehicle/:vehicle_id', auth, getVehicleLocation);
router.get('/active', auth, getActiveVehicles);
router.get('/history/:vehicle_id', auth, getRouteHistory);

module.exports = router;
