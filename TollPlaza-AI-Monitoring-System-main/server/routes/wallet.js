const router = require('express').Router();
const auth = require('../middleware/auth');
const {
  getAllWallets,
  getWallet,
  rechargeWallet,
  deductToll,
  getLowBalanceAlerts,
  toggleAutoRecharge,
  getRechargeHistory
} = require('../controllers/walletController');

router.get('/all', auth, getAllWallets);
router.get('/', auth, getWallet);
router.get('/history/:vehicle_id', auth, getRechargeHistory);
router.post('/recharge', auth, rechargeWallet);
router.post('/deduct', auth, deductToll);
router.get('/low-balance', auth, getLowBalanceAlerts);
router.put('/auto-recharge', auth, toggleAutoRecharge);

module.exports = router;
