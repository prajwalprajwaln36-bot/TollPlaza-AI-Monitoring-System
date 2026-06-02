const router = require('express').Router();
const auth = require('../middleware/auth');
const {
  getPasses,
  issuePass,
  getPassUsage,
  renewPass,
  checkPass
} = require('../controllers/passController');

router.get('/', auth, getPasses);
router.post('/', auth, issuePass);
router.get('/:pass_id/usage', auth, getPassUsage);
router.put('/:id/renew', auth, renewPass);
router.get('/check', auth, checkPass);

module.exports = router;
