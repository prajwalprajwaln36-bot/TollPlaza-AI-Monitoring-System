const router = require('express').Router();
const auth = require('../middleware/auth');
const {
  getBlacklist,
  addToBlacklist,
  removeFromBlacklist,
  checkBlacklist
} = require('../controllers/blacklistController');

router.get('/', auth, getBlacklist);
router.post('/', auth, addToBlacklist);
router.delete('/:id', auth, removeFromBlacklist);
router.get('/check', auth, checkBlacklist);

module.exports = router;
