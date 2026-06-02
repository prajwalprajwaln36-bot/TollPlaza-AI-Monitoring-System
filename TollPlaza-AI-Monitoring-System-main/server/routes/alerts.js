const router = require('express').Router();
const auth = require('../middleware/auth');
const { getAlerts, addAlert, updateAlertStatus } = require('../controllers/alertController');

router.get('/', auth, getAlerts);
router.post('/', auth, addAlert);
router.put('/:id/status', auth, updateAlertStatus);

module.exports = router;
