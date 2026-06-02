const router = require('express').Router();
const auth = require('../middleware/auth');
const {
  getBackupHistory,
  createBackup,
  scheduledBackup,
  exportSQL,
  restoreBackup
} = require('../controllers/backupController');

router.get('/history', auth, getBackupHistory);
router.post('/create', auth, createBackup);
router.post('/scheduled', auth, scheduledBackup);
router.get('/export', auth, exportSQL);
router.post('/restore', auth, restoreBackup);

module.exports = router;
