const router = require('express').Router();
const auth = require('../middleware/auth');
const { getPredictions, generatePrediction, getTrafficAnalytics } = require('../controllers/trafficController');

router.get('/predictions', auth, getPredictions);
router.post('/predict', auth, generatePrediction);
router.get('/analytics', auth, getTrafficAnalytics);

module.exports = router;
