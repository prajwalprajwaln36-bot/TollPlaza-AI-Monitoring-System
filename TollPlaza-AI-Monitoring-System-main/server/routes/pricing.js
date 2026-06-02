const router = require('express').Router();
const auth = require('../middleware/auth');
const admin = require('../middleware/admin');
const {
  getAllPrices,
  updatePrice,
  updatePricesBatch,
  getPricingHistory
} = require('../controllers/tollPricingController');

router.get('/', auth, getAllPrices);
router.post('/update', [auth, admin], updatePrice);
router.post('/batch-update', [auth, admin], updatePricesBatch);
router.get('/history', [auth, admin], getPricingHistory);

module.exports = router;
