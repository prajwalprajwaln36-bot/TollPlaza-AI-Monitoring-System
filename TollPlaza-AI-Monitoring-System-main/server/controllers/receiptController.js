const pool = require('../config/db');
const PDFDocument = require('pdfkit');


// Generate receipt number
const generateReceiptNumber = () => {
  const date = new Date();
  const timestamp = date.getTime();
  return `RCP-${date.getFullYear()}${(date.getMonth()+1).toString().padStart(2,'0')}${date.getDate().toString().padStart(2,'0')}-${timestamp.toString().slice(-6)}`;
};

// Generate QR code data
const generateQRData = (transaction) => {
  return JSON.stringify({
    txn_id: transaction.id,
    receipt_no: transaction.receipt_number,
    vehicle: transaction.vehicle_number,
    vehicle_type: transaction.vehicle_type,
    amount: transaction.amount,
    lane: transaction.lane_number,
    time: transaction.transaction_time,
    payment_method: transaction.payment_method,
    status: transaction.payment_status
  });
};

// Create receipt
exports.createReceipt = async (req, res) => {
  const { transaction_id } = req.body;

  try {
    // Check if transaction exists
    const [transactions] = await pool.query(`
      SELECT t.*, v.vehicle_number, v.vehicle_type, tl.lane_number
      FROM transactions t
      JOIN vehicles v ON t.vehicle_id = v.id
      JOIN toll_lanes tl ON t.toll_lane_id = tl.id
      WHERE t.id = ?
    `, [transaction_id]);

    if (transactions.length === 0) {
      return res.status(404).json({ message: 'Transaction not found' });
    }

    // Check if receipt already exists
    const [existing] = await pool.query('SELECT * FROM receipts WHERE transaction_id = ?', [transaction_id]);
    if (existing.length > 0) {
      return res.status(400).json({ message: 'Receipt already exists', receipt: existing[0] });
    }

    const transaction = transactions[0];
    const receipt_number = generateReceiptNumber();
    const qr_data = generateQRData({...transaction, receipt_number});

    const [result] = await pool.query(
      'INSERT INTO receipts (transaction_id, receipt_number, qr_code_data) VALUES (?, ?, ?)',
      [transaction_id, receipt_number, qr_data]
    );

    await pool.query('UPDATE transactions SET receipt_generated = TRUE WHERE id = ?', [transaction_id]);

    res.status(201).json({
      message: 'Receipt created successfully',
      receipt_id: result.insertId,
      receipt_number,
      qr_code_data: qr_data
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// Get receipt by transaction
exports.getReceipt = async (req, res) => {
  const { transaction_id } = req.params;

  try {
    const [receipts] = await pool.query(`
      SELECT r.*, t.amount, t.payment_method, t.payment_status, t.transaction_time,
             v.vehicle_number, v.vehicle_type, v.owner_name, tl.lane_number
      FROM receipts r
      JOIN transactions t ON r.transaction_id = t.id
      JOIN vehicles v ON t.vehicle_id = v.id
      JOIN toll_lanes tl ON t.toll_lane_id = tl.id
      WHERE r.transaction_id = ?
    `, [transaction_id]);

    if (receipts.length === 0) {
      return res.status(404).json({ message: 'Receipt not found' });
    }

    res.json(receipts[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// Get receipt by number
exports.getReceiptByNumber = async (req, res) => {
  const { receipt_number } = req.params;

  try {
    const [receipts] = await pool.query(`
      SELECT r.*, t.amount, t.payment_method, t.payment_status, t.transaction_time,
             v.vehicle_number, v.vehicle_type, v.owner_name, tl.lane_number
      FROM receipts r
      JOIN transactions t ON r.transaction_id = t.id
      JOIN vehicles v ON t.vehicle_id = v.id
      JOIN toll_lanes tl ON t.toll_lane_id = tl.id
      WHERE r.receipt_number = ?
    `, [receipt_number]);

    if (receipts.length === 0) {
      return res.status(404).json({ message: 'Receipt not found' });
    }

    res.json(receipts[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// Download receipt (increment counter)
exports.downloadReceipt = async (req, res) => {
  const { id } = req.params;

  try {
    await pool.query('UPDATE receipts SET downloaded_count = downloaded_count + 1 WHERE id = ?', [id]);
    res.json({ message: 'Download count incremented' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// Print receipt (increment counter)
exports.printReceipt = async (req, res) => {
  const { id } = req.params;

  try {
    await pool.query('UPDATE receipts SET printed_count = printed_count + 1 WHERE id = ?', [id]);
    res.json({ message: 'Print count incremented' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// Generate PDF receipt
exports.generatePDF = async (req, res) => {
  const { transaction_id } = req.params;

  try {
    const [receipts] = await pool.query(`
      SELECT r.*, t.amount, t.payment_method, t.payment_status, t.transaction_time,
             v.vehicle_number, v.vehicle_type, v.owner_name, tl.lane_number
      FROM receipts r
      JOIN transactions t ON r.transaction_id = t.id
      JOIN vehicles v ON t.vehicle_id = v.id
      JOIN toll_lanes tl ON t.toll_lane_id = tl.id
      WHERE r.transaction_id = ?
    `, [transaction_id]);

    if (receipts.length === 0) {
      return res.status(404).json({ message: 'Receipt not found' });
    }

    const receipt = receipts[0];
    const doc = new PDFDocument({ margin: 50 });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=receipt-${receipt.receipt_number}.pdf`);

    doc.pipe(res);

    // Design the PDF
    doc.fontSize(25).fillColor('#1e293b').text('TOLL PLAZA RECEIPT', { align: 'center', underline: true });
    doc.moveDown(2);
    
    doc.fontSize(10).fillColor('#64748b').text('TRANSACTION DETAILS', { characterSpacing: 1 });
    doc.moveTo(50, doc.y).lineTo(550, doc.y).stroke('#e2e8f0');
    doc.moveDown();
    
    doc.fontSize(12).fillColor('#000').text(`Receipt No: ${receipt.receipt_number}`);
    doc.text(`Date/Time: ${new Date(receipt.transaction_time).toLocaleString()}`);
    doc.moveDown();
    
    doc.text(`Vehicle No: ${receipt.vehicle_number}`);
    doc.text(`Vehicle Category: ${receipt.vehicle_type.toUpperCase()}`);
    doc.text(`Owner: ${receipt.owner_name || 'Registered Fleet'}`);
    doc.moveDown();
    
    doc.text(`Lane Access: Node 0${receipt.lane_number}`);
    doc.text(`Settlement: ${receipt.payment_method.replace('_', ' ').toUpperCase()}`);
    doc.moveDown();
    
    doc.rect(50, doc.y, 500, 50).fill('#f8fafc');
    doc.fillColor('#1e40af').fontSize(20).text(`AMOUNT PAID: ₹${receipt.amount}`, 70, doc.y - 35, { align: 'right' });
    
    doc.moveDown(4);
    doc.fillColor('#94a3b8').fontSize(10).text('This is a computer-generated digital receipt.', { align: 'center' });
    doc.text('© 2026 TollPlaza AI Monitoring System', { align: 'center' });

    doc.end();

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

