const router = require('express').Router();
const auth = require('../middleware/auth');
const {
  getBans,
  banVehicle,
  unbanVehicle,
  getBanHistory
} = require('../controllers/banController');

router.get('/', auth, getBans);
router.post('/', auth, banVehicle);
router.delete('/:id', auth, unbanVehicle);
router.get('/history/:vehicle_id', auth, getBanHistory);

module.exports = router;
