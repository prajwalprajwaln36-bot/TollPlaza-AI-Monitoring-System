const router = require('express').Router();
const auth = require('../middleware/auth');
const { register, login, getProfile, logout } = require('../controllers/authController');

router.post('/register', register);
router.post('/login', login);
router.get('/profile', auth, getProfile);
router.post('/logout', auth, logout);

module.exports = router;
