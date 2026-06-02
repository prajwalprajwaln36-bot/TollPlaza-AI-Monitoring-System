const router = require('express').Router();
const pool = require('../config/db');
const bcrypt = require('bcryptjs');
const auth = require('../middleware/auth');
const authorizeRole = require('../middleware/authorizeRole');

// Get all operators (Admin only)
router.get('/operators', auth, authorizeRole('ADMIN'), async (req, res) => {
  try {
    const [operators] = await pool.query('SELECT id, name, username, email, role, created_at FROM users WHERE role = "OPERATOR"');
    res.json(operators);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error fetching operators' });
  }
});

// Add new operator (Admin only)
router.post('/operators', auth, authorizeRole('ADMIN'), async (req, res) => {
  const { name, username, email, password } = req.body;
  if (!username || !email || !password) {
    return res.status(400).json({ message: 'Username, email, and password are required' });
  }
  try {
    const [existing] = await pool.query('SELECT * FROM users WHERE email = ? OR username = ?', [email, username]);
    if (existing.length > 0) {
      return res.status(400).json({ message: 'Operator with this email or username already exists' });
    }
    const hashedPassword = await bcrypt.hash(password, 10);
    const [result] = await pool.query(
      'INSERT INTO users (name, username, email, password, role) VALUES (?, ?, ?, ?, "OPERATOR")',
      [name || username, username, email, hashedPassword]
    );
    res.status(201).json({ 
      message: 'Operator created successfully', 
      operator: { id: result.insertId, name: name || username, username, email, role: 'OPERATOR' } 
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error creating operator' });
  }
});

// Remove operator (Admin only)
router.delete('/operators/:id', auth, authorizeRole('ADMIN'), async (req, res) => {
  const { id } = req.params;
  try {
    const [result] = await pool.query('DELETE FROM users WHERE id = ? AND role = "OPERATOR"', [id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Operator not found or not an operator' });
    }
    res.json({ message: 'Operator removed successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error removing operator' });
  }
});

module.exports = router;
