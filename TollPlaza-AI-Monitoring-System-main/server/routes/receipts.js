const router = require('express').Router();
const auth = require('../middleware/auth');
const {
  createReceipt,
  getReceipt,
  getReceiptByNumber,
  downloadReceipt,
  printReceipt,
  generatePDF
} = require('../controllers/receiptController');

router.post('/', auth, createReceipt);
router.get('/transaction/:transaction_id', auth, getReceipt);
router.get('/number/:receipt_number', auth, getReceiptByNumber);
router.put('/:id/download', auth, downloadReceipt);
router.put('/:id/print', auth, printReceipt);
router.get('/:transaction_id/pdf', generatePDF);



module.exports = router;
