const router = require('express').Router();
const auth = require('../middleware/auth');
const { 
  getLanes, 
  updateLaneStatus,
  createLane,
  deleteLane
} = require('../controllers/tollLaneController');

router.get('/', auth, getLanes);
router.post('/', auth, createLane);
router.put('/:id/status', auth, updateLaneStatus);
router.delete('/:id', auth, deleteLane);

module.exports = router;

