const router = require('express').Router();
const auth = require('../middleware/auth');
const admin = require('../middleware/admin');
const { getSettings, saveSettings, resetSettings } = require('../controllers/settingsController');

router.get('/', auth, getSettings);
router.post('/save', [auth, admin], saveSettings);
router.post('/reset', [auth, admin], resetSettings);

module.exports = router;
