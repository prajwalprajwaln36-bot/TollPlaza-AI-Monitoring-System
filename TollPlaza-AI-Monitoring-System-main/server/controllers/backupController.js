const pool = require('../config/db');
const fs = require('fs');
const path = require('path');

const backupDir = path.join(__dirname, '../backups');
if (!fs.existsSync(backupDir)) {
  fs.mkdirSync(backupDir, { recursive: true });
}

// Get backup history
exports.getBackupHistory = async (req, res) => {
  try {
    const [backups] = await pool.query(`
      SELECT bl.*, u.username as scheduled_by_user
      FROM backup_logs bl
      LEFT JOIN users u ON bl.scheduled_by = u.id
      ORDER BY bl.created_at DESC
    `);
    res.json(backups);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// Create backup (simulation)
exports.createBackup = async (req, res) => {
  const { backup_type } = req.body;
  const scheduled_by = req.user?.id;
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const backupPath = `/backups/tollplaza_${timestamp}.sql`;
  const backupSize = `${(Math.random() * 2 + 1).toFixed(2)}MB`;

  try {
    // Simulate backup creation
    const [result] = await pool.query(
      'INSERT INTO backup_logs (backup_type, backup_path, backup_size, status, scheduled_by) VALUES (?, ?, ?, ?, ?)',
      [backup_type || 'manual', backupPath, backupSize, 'success', scheduled_by]
    );

    res.status(201).json({
      message: 'Backup created successfully',
      backup_id: result.insertId,
      backup_path: backupPath,
      backup_size: backupSize
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// Simulate scheduled backup
exports.scheduledBackup = async (req, res) => {
  try {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const backupPath = `/backups/tollplaza_scheduled_${timestamp}.sql`;
    const backupSize = `${(Math.random() * 2 + 1).toFixed(2)}MB`;

    await pool.query(
      'INSERT INTO backup_logs (backup_type, backup_path, backup_size, status) VALUES (?, ?, ?, ?)',
      ['scheduled', backupPath, backupSize, 'success']
    );

    res.json({ message: 'Scheduled backup completed' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// Export SQL (simulation)
exports.exportSQL = async (req, res) => {
  try {
    // In real implementation, this would generate actual SQL dump
    const sqlContent = `-- TollPlaza Database Export
-- Generated: ${new Date().toISOString()}

-- This is a simulated SQL export
-- In production, use mysqldump or similar

USE tollplaza;

-- Tables would be exported here
`;

    res.setHeader('Content-Type', 'application/sql');
    res.setHeader('Content-Disposition', `attachment; filename=tollplaza_export_${Date.now()}.sql`);
    res.send(sqlContent);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// Restore from backup (simulation)
exports.restoreBackup = async (req, res) => {
  const { backup_id } = req.body;

  try {
    const [backup] = await pool.query('SELECT * FROM backup_logs WHERE id = ?', [backup_id]);

    if (backup.length === 0) {
      return res.status(404).json({ message: 'Backup not found' });
    }

    // Simulate restore
    res.json({
      message: 'Backup restored successfully (simulated)',
      backup: backup[0]
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};
