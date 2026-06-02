const router = require('express').Router();
const auth = require('../middleware/auth');
const admin = require('../middleware/admin');
const { 
  blockVehicle, 
  restoreVehicle, 
  getBlocklist, 
  getSecurityStats 
} = require('../controllers/securityController');

router.post('/block', [auth, admin], blockVehicle);
router.put('/restore/:id', [auth, admin], restoreVehicle);
router.get('/list', [auth, admin], getBlocklist);
router.get('/stats', [auth, admin], getSecurityStats);

module.exports = router;
