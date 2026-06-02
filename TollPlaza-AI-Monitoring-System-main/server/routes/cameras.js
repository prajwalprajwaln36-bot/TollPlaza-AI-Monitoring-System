const router = require('express').Router();
const auth = require('../middleware/auth');
const { getCameras, updateCameraStatus } = require('../controllers/cameraController');

router.get('/', auth, getCameras);
router.put('/:id/status', auth, updateCameraStatus);

module.exports = router;
