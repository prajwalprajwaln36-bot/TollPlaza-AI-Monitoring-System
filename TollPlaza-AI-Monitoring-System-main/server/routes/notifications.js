const router = require('express').Router();
const auth = require('../middleware/auth');
const { getNotifications, markAsRead, addNotification } = require('../controllers/notificationController');

router.get('/', auth, getNotifications);
router.put('/:id/read', auth, markAsRead);
router.post('/', auth, addNotification);

module.exports = router;
