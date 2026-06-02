const pool = require('../config/db');

(async () => {
  try {
    console.log('Synchronizing System Settings table...');
    
    // Create system_settings table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS system_settings (
        setting_key VARCHAR(255) PRIMARY KEY,
        setting_value TEXT NOT NULL,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);
    console.log('system_settings table created or verified.');

    // Seed default cyberpunk configurations
    const defaults = {
      // 1. General Settings
      'general_plaza_name': 'TollPlaza AI - Sector 7 Mainframe',
      'general_contact_number': '+91-9876543210',
      'general_support_email': 'mainframe@tollplaza.ai',
      'general_address': 'Sector 7 Highway Terminal, Cyber City',
      'general_currency': 'INR',
      'general_timezone': 'IST',
      'general_date_format': 'DD-MM-YYYY',

      // 3. RFID & FASTag Settings
      'rfid_enabled': 'true',
      'rfid_auto_detect': 'true',
      'rfid_auto_barrier': 'true',
      'rfid_duplicate_detection': 'true',
      'rfid_timeout': '3000',

      // 4. Toll Lane Modes & Assignment
      'lane_manual_mode': 'false',
      'lane_emergency_override': 'false',
      'lane_vip_enabled': 'true',

      // 5. Payment Settings
      'payment_upi_enabled': 'true',
      'payment_card_enabled': 'true',
      'payment_cash_enabled': 'true',
      'payment_wallet_enabled': 'true',
      'payment_gst_percent': '18',
      'payment_auto_receipt': 'true',
      'payment_refunds_enabled': 'true',
      'payment_verification_required': 'true',

      // 6. Camera & AI Settings
      'camera_anpr_enabled': 'true',
      'camera_speed_detection': 'true',
      'camera_motion_sensitivity': '80',
      'camera_stream_quality': '1080p',
      'camera_ai_sensitivity': '90',

      // 7. Alert Settings
      'alert_overspeed_enabled': 'true',
      'alert_blacklist_enabled': 'true',
      'alert_offline_enabled': 'true',
      'alert_blocked_lane_enabled': 'true',
      'alert_sms_notif': 'true',
      'alert_email_notif': 'true',
      'alert_sound_alarm': 'true',

      // 8. User Permission Roles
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

      // 9. Security Settings
      'security_jwt_expiry': '8h',
      'security_password_strength': 'strong',
      'security_2fa_enabled': 'false',
      'security_session_timeout': '30',
      'security_failed_login_limit': '5',
      'security_ip_blocklist': '192.168.1.100, 10.0.0.45',

      // 10. Reports & Analytics
      'reports_daily_auto': 'true',
      'reports_weekly_revenue': 'true',
      'reports_export_formats': 'PDF, Excel',

      // 11. Backup frequency
      'backup_auto_frequency': 'daily',
      'backup_db_health': '98',

      // 12. Theme Customization
      'theme_accent_color': '#14b8a6', // Teal glow
      'theme_sidebar_style': 'futuristic-glass',
      'theme_animations_enabled': 'true',
      'theme_font_size': 'medium',

      // 13. AI Smart Features
      'ai_traffic_prediction': 'true',
      'ai_smart_lane_recommend': 'true',
      'ai_vehicle_density_analysis': 'true',
      'ai_fraud_detection': 'true',
      'ai_congestion_warning': 'true'
    };

    for (const [key, val] of Object.entries(defaults)) {
      await pool.query(
        'INSERT IGNORE INTO system_settings (setting_key, setting_value) VALUES (?, ?)',
        [key, val]
      );
    }
    
    console.log('System Settings seeded successfully.');
  } catch (err) {
    console.error('System settings synchronization failed:', err);
  } finally {
    await pool.end();
  }
})();
