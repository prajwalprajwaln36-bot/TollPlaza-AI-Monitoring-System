const router = require('express').Router();
const auth = require('../middleware/auth');
const admin = require('../middleware/admin');
const { 
  getTransactions, 
  addTransaction, 
  getRevenueReport,
  clearAllTransactions,
  deleteBulkTransactions,
  getTransactionHistoryByVehicle
} = require('../controllers/transactionController');

router.get('/', auth, getTransactions);
router.get('/history/:vehicleId', auth, getTransactionHistoryByVehicle);
router.post('/', auth, addTransaction);
router.get('/revenue', [auth, admin], getRevenueReport);
router.delete('/clear', [auth, admin], clearAllTransactions);
router.post('/bulk-delete', [auth, admin], deleteBulkTransactions);

module.exports = router;

