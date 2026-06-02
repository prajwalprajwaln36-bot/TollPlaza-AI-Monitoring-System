const pool = require('../config/db');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const validators = require('../utils/validators');

exports.register = async (req, res) => {
  const { username: reqUsername, email, password, name, role, phone } = req.body;

  const emailError = validators.validateEmail(email);
  if (emailError) return res.status(400).json({ message: emailError });

  const passwordError = validators.validatePassword(password);
  if (passwordError) return res.status(400).json({ message: passwordError });

  // Generate or sanitize username
  let username = reqUsername;
  if (!username) {
    let baseUsername = email.split('@')[0].replace(/[^a-zA-Z0-9_-]/g, '');
    if (baseUsername.length < 3) baseUsername = 'user_' + baseUsername;
    username = `${baseUsername}_${Math.floor(1000 + Math.random() * 9000)}`;
  } else {
    const usernameError = validators.validateUsername(username);
    if (usernameError) return res.status(400).json({ message: usernameError });
  }

  // Default role to USER if not specified or invalid
  let assignedRole = 'USER';
  if (role) {
    const r = role.toUpperCase();
    if (['ADMIN', 'OPERATOR', 'SECURITY', 'ACCOUNTANT', 'USER'].includes(r)) {
      assignedRole = r;
    }
  }

  const assignedName = name || req.body.full_name || username;
  const avatar = `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(username)}`;

  try {
    const [existing] = await pool.query('SELECT * FROM users WHERE email = ? OR username = ?', [email, username]);
    if (existing.length > 0) return res.status(400).json({ message: 'User with this email or username already exists' });

    const hashedPassword = await bcrypt.hash(password, 10);
    
    // We insert into users writing both name and full_name for compatibility
    await pool.query(
      'INSERT INTO users (name, full_name, username, email, password, role, phone, avatar) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [assignedName, assignedName, username, email, hashedPassword, assignedRole, phone || null, avatar]
    );

    res.status(201).json({ message: 'User registered successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.login = async (req, res) => {
  const { email, password } = req.body;

  const emailError = validators.validateEmail(email);
  if (emailError) return res.status(400).json({ message: emailError });

  const passwordError = validators.validatePassword(password);
  if (passwordError) return res.status(400).json({ message: passwordError });

  try {
    const [users] = await pool.query('SELECT * FROM users WHERE email = ?', [email]);
    if (users.length === 0) return res.status(400).json({ message: 'Invalid credentials' });

    const user = users[0];
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(400).json({ message: 'Invalid credentials' });

    // Update online status and last login
    await pool.query('UPDATE users SET is_online = TRUE, last_login = NOW() WHERE id = ?', [user.id]);

    // Insert login history
    const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress || '127.0.0.1';
    const userAgent = req.headers['user-agent'] || 'unknown';
    try {
      await pool.query('INSERT INTO login_history (user_id, ip_address, user_agent) VALUES (?, ?, ?)', [user.id, ip, userAgent]);
    } catch (historyErr) {
      console.error('Failed to log login history:', historyErr.message);
    }

    // Generate JWT token containing: userId, role, name, username
    const payload = { 
      user: { 
        id: user.id, 
        userId: user.id, 
        role: user.role, 
        name: user.full_name || user.name || user.username,
        username: user.username 
      },
      id: user.id,
      userId: user.id,
      role: user.role,
      name: user.full_name || user.name || user.username,
      username: user.username
    };
    const token = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '8h' });

    res.json({
      token,
      user: { 
        id: user.id, 
        userId: user.id,
        name: user.full_name || user.name || user.username,
        username: user.username, 
        email: user.email, 
        role: user.role,
        avatar: user.avatar,
        phone: user.phone,
        is_online: true,
        last_login: new Date()
      }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.getProfile = async (req, res) => {
  try {
    const [users] = await pool.query('SELECT id, name, full_name, username, email, role, phone, avatar, is_online, last_login, created_at FROM users WHERE id = ?', [req.user.id]);
    if (users.length === 0) return res.status(404).json({ message: 'User not found' });
    res.json({ user: users[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error fetching profile' });
  }
};

exports.logout = async (req, res) => {
  try {
    if (req.user && req.user.id) {
      await pool.query('UPDATE users SET is_online = FALSE WHERE id = ?', [req.user.id]);
    }
    res.json({ message: 'Logged out successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error logging out' });
  }
};
