const router = require('express').Router();
const auth = require('../middleware/auth');
const { getVehicles, addVehicle, updateVehicle, deleteVehicle, searchVehicle } = require('../controllers/vehicleController');

router.get('/', auth, getVehicles);
router.post('/', auth, addVehicle);
router.put('/:id', auth, updateVehicle);
router.delete('/:id', auth, deleteVehicle);
router.get('/search', auth, searchVehicle);

module.exports = router;
