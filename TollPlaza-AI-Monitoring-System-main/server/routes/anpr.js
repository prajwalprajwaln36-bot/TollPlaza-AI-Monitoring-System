const router = require('express').Router();
const auth = require('../middleware/auth');
const { detectPlate, getLogs, clearAllLogs, deleteBulkLogs } = require('../controllers/anprController');

router.post('/detect', auth, detectPlate);
router.get('/logs', auth, getLogs);
router.delete('/logs/clear', auth, clearAllLogs);
router.post('/logs/bulk-delete', auth, deleteBulkLogs);


module.exports = router;
