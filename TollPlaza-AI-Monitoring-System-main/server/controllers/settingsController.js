const pool = require('../config/db');

// GET all system settings as a dictionary
exports.getSettings = async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT setting_key, setting_value FROM system_settings');
    const settings = {};
    rows.forEach(r => {
      // Try parsing JSON if applicable (for role permissions)
      try {
        settings[r.setting_key] = JSON.parse(r.setting_value);
      } catch (e) {
        settings[r.setting_key] = r.setting_value;
      }
    });
    res.json(settings);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error retrieving system settings' });
  }
};

// SAVE / UPDATE settings (expects a dictionary of key-value changes)
exports.saveSettings = async (req, res) => {
  const updates = req.body;
  if (!updates || typeof updates !== 'object') {
    return res.status(400).json({ message: 'Invalid updates payload' });
  }

  let conn;
  try {
    conn = await pool.getConnection();
    await conn.beginTransaction();

    for (const [key, value] of Object.entries(updates)) {
      const stringVal = typeof value === 'object' ? JSON.stringify(value) : String(value);
      await conn.query(
        'INSERT INTO system_settings (setting_key, setting_value) VALUES (?, ?) ON DUPLICATE KEY UPDATE setting_value = ?',
        [key, stringVal, stringVal]
      );
    }

    await conn.commit();
    res.json({ message: 'Settings saved successfully' });
  } catch (err) {
    if (conn) await conn.rollback();
    console.error(err);
    res.status(500).json({ message: 'Server error saving settings' });
  } finally {
    if (conn) conn.release();
  }
};

// RESET all settings to system defaults
exports.resetSettings = async (req, res) => {
  const defaults = {
    'general_plaza_name': 'TollPlaza AI - Sector 7 Mainframe',
    'general_contact_number': '+91-9876543210',
    'general_support_email': 'mainframe@tollplaza.ai',
    'general_address': 'Sector 7 Highway Terminal, Cyber City',
    'general_currency': 'INR',
    'general_timezone': 'IST',
    'general_date_format': 'DD-MM-YYYY',
    'rfid_enabled': 'true',
    'rfid_auto_detect': 'true',
    'rfid_auto_barrier': 'true',
    'rfid_duplicate_detection': 'true',
    'rfid_timeout': '3000',
    'lane_manual_mode': 'false',
    'lane_emergency_override': 'false',
    'lane_vip_enabled': 'true',
    'payment_upi_enabled': 'true',
    'payment_card_enabled': 'true',
    'payment_cash_enabled': 'true',
    'payment_wallet_enabled': 'true',
    'payment_gst_percent': '18',
    'payment_auto_receipt': 'true',
    'payment_refunds_enabled': 'true',
    'payment_verification_required': 'true',
    'camera_anpr_enabled': 'true',
    'camera_speed_detection': 'true',
    'camera_motion_sensitivity': '80',
    'camera_stream_quality': '1080p',
    'camera_ai_sensitivity': '90',
    'alert_overspeed_enabled': 'true',
    'alert_blacklist_enabled': 'true',
    'alert_offline_enabled': 'true',
    'alert_blocked_lane_enabled': 'true',
    'alert_sms_notif': 'true',
    'alert_email_notif': 'true',
    'alert_sound_alarm': 'true',
    'role_permissions_operator': JSON.stringify({
      manage_vehicles: true,
      view_reports: true,
      manage_lanes: false,
      delete_transactions: false,
      edit_settings: false,
      user_management: false
    }),
    'role_permissions_security': JSON.stringify({
      manage_vehicles: false,
      view_reports: false,
      manage_lanes: true,
      delete_transactions: false,
      edit_settings: false,
      user_management: false
    }),
    'security_jwt_expiry': '8h',
    'security_password_strength': 'strong',
    'security_2fa_enabled': 'false',
    'security_session_timeout': '30',
    'security_failed_login_limit': '5',
    'security_ip_blocklist': '192.168.1.100, 10.0.0.45',
    'reports_daily_auto': 'true',
    'reports_weekly_revenue': 'true',
    'reports_export_formats': 'PDF, Excel',
    'backup_auto_frequency': 'daily',
    'backup_db_health': '98',
    'theme_accent_color': '#14b8a6',
    'theme_sidebar_style': 'futuristic-glass',
    'theme_animations_enabled': 'true',
    'theme_font_size': 'medium',
    'ai_traffic_prediction': 'true',
    'ai_smart_lane_recommend': 'true',
    'ai_vehicle_density_analysis': 'true',
    'ai_fraud_detection': 'true',
    'ai_congestion_warning': 'true'
  };

  try {
    for (const [key, val] of Object.entries(defaults)) {
      await pool.query(
        'INSERT INTO system_settings (setting_key, setting_value) VALUES (?, ?) ON DUPLICATE KEY UPDATE setting_value = ?',
        [key, val, val]
      );
    }
    res.json({ message: 'Settings reset to system defaults successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error resetting system settings' });
  }
};
