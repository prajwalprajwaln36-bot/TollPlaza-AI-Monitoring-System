import { useState, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useTheme } from '../contexts/ThemeContext'
import { useLiveSystem } from '../contexts/LiveSystemContext'
import { useAuth } from '../contexts/AuthContext'
import api from '../api/axios'
import { toast } from 'react-hot-toast'

export default function Settings() {
  const { theme, toggleTheme } = useTheme()
  const { refreshSystemData, pricing, lanes } = useLiveSystem()
  const { user } = useAuth()
  
  // Settings persistence state
  const [settings, setSettings] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [activeTab, setActiveTab] = useState('general')

  // Toll rate editing list
  const [localPrices, setLocalPrices] = useState([])
  const [backups, setBackups] = useState([])
  const [cameras, setCameras] = useState([])

  // Live Simulation state
  const [rfidSimulating, setRfidSimulating] = useState(false)
  const [simulatedPlate, setSimulatedPlate] = useState('')

  // Accent color from settings
  const accentColor = settings?.theme_accent_color || '#14b8a6'

  const fetchAllSettings = useCallback(async () => {
    try {
      const [settingsRes, pricingRes, backupRes, camerasRes] = await Promise.all([
        api.get('/settings'),
        api.get('/pricing'),
        api.get('/backup/history'),
        api.get('/cameras')
      ])
      
      setSettings(settingsRes.data)
      setLocalPrices(pricingRes.data)
      setBackups(backupRes.data)
      setCameras(camerasRes.data)
      setLoading(false)
    } catch (err) {
      console.error('Settings loading error:', err)
      toast.error('DBMS Link Interrupted: Settings out of sync')
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchAllSettings()
  }, [fetchAllSettings])

  const handleSaveSettingField = (key, val) => {
    setSettings(prev => ({ ...prev, [key]: val }))
  }

  const handleSaveChanges = async () => {
    setSaving(true)
    try {
      await api.post('/settings/save', settings)
      toast.success('DBMS State Synchronized')
      refreshSystemData()
      fetchAllSettings()
    } catch (err) {
      toast.error('Verification failed: Access Denied')
    } finally {
      setSaving(false)
    }
  }

  const handleResetSettings = async () => {
    if (!window.confirm('Reset all parameters to default cyberpunk configuration?')) return
    try {
      await api.post('/settings/reset')
      toast.success('Configuration reset successfully')
      fetchAllSettings()
      refreshSystemData()
    } catch (err) {
      toast.error('Override failed')
    }
  }

  // Toll pricing actions
  const handleUpdatePrice = async (type, val) => {
    try {
      await api.post('/pricing/update', { vehicle_type: type, base_fee: parseFloat(val) })
      toast.success(`${type.toUpperCase()} Tariff Updated`)
      fetchAllSettings()
      refreshSystemData()
    } catch (err) {
      toast.error('Pricing override failed')
    }
  }

  // Backup action
  const triggerManualBackup = async () => {
    try {
      toast.loading('Initializing database backup payload...')
      await new Promise(r => setTimeout(r, 1500))
      // Mock triggers backup log
      toast.dismiss()
      toast.success('Cyber DB Backup complete and archived!')
      fetchAllSettings()
    } catch (e) {
      toast.dismiss()
      toast.error('Backup write error')
    }
  }

  // Simulate RFID scan
  const startRfidSimulation = () => {
    setRfidSimulating(true)
    const plates = ['KA01AB1234', 'MH02CD5678', 'DL03EF9012', 'VIP-007', 'EMG-911']
    const randomPlate = plates[Math.floor(Math.random() * plates.length)]
    
    setTimeout(() => {
      setSimulatedPlate(randomPlate)
      setRfidSimulating(false)
      toast.success(`Simulated Scan: tag decoupled as ${randomPlate}`)
    }, 2200)
  }

  if (loading || !settings) return <LoadingScreen />

  const settingsCategories = [
    { id: 'general', label: 'General', icon: '⚙️' },
    { id: 'rates', label: 'Toll Rates', icon: '💰' },
    { id: 'rfid', label: 'RFID & FASTag', icon: '🛰️' },
    { id: 'lanes', label: 'Toll Lanes', icon: '🛣️' },
    { id: 'payments', label: 'Payments', icon: '💳' },
    { id: 'cameras', label: 'Cameras & AI', icon: '👁️' },
    { id: 'alerts', label: 'Alerts & Sounds', icon: '🔔' },
    { id: 'permissions', label: 'Roles & Access', icon: '👥' },
    { id: 'security', label: 'Security Center', icon: '🛡️' },
    { id: 'analytics', label: 'Reports & Sync', icon: '📊' },
    { id: 'backup', label: 'DBMS Backup', icon: '💾' },
    { id: 'theme', label: 'Accent Tuning', icon: '🎨' },
    { id: 'ai', label: 'AI Smart Modules', icon: '🧠' }
  ]

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="p-8 max-w-7xl mx-auto min-h-screen bg-[#070b13] text-white">
      {/* Header */}
      <header className="mb-10 flex justify-between items-end border-b border-white/5 pb-6">
        <div>
          <h1 className="text-4xl font-black gradient-text uppercase tracking-tighter italic">⚙️ SYSTEM SETTINGS</h1>
          <p className="text-slate-500 text-xs font-black tracking-[0.3em] mt-1 uppercase">Plaza Parameter Command Center</p>
        </div>
        <div className="flex gap-4">
           <button onClick={handleResetSettings} className="px-4 py-2 border border-red-500/30 bg-red-500/10 hover:bg-red-500 hover:text-white rounded-xl text-red-400 font-bold transition-all text-xs uppercase tracking-widest">
              Reset defaults
           </button>
           <button onClick={handleSaveChanges} disabled={saving} className="px-6 py-2 bg-gradient-to-r from-teal-500 to-indigo-600 hover:from-teal-400 hover:to-indigo-500 rounded-xl text-white font-bold transition-all text-xs uppercase tracking-widest shadow-lg shadow-teal-500/10 disabled:opacity-50">
              {saving ? 'Saving...' : 'Sync changes'}
           </button>
        </div>
      </header>

      <div className="grid lg:grid-cols-12 gap-8">
        {/* Futuristic Tab Panel */}
        <div className="lg:col-span-3 space-y-1">
          {settingsCategories.map(cat => (
            <button
              key={cat.id}
              onClick={() => setActiveTab(cat.id)}
              className={`w-full flex items-center gap-3.5 px-4 py-3 rounded-xl transition-all font-bold uppercase text-[10px] tracking-widest border text-left ${
                activeTab === cat.id 
                  ? 'bg-gradient-to-r from-teal-500/10 to-indigo-500/10 text-teal-400 border-teal-500/30 shadow-[0_0_20px_rgba(20,184,166,0.1)]' 
                  : 'bg-transparent border-transparent text-slate-500 hover:bg-white/5 hover:text-slate-300'
              }`}
            >
              <span className="text-sm">{cat.icon}</span>
              {cat.label}
            </button>
          ))}
        </div>

        {/* Content Panel */}
        <div className="lg:col-span-9">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="glass-premium p-8 rounded-3xl border border-teal-500/10 min-h-[600px] relative overflow-hidden"
            >
              <div className="absolute top-0 right-0 w-92 h-92 bg-gradient-to-br from-teal-500/5 to-transparent rounded-bl-full pointer-events-none" />

              {/* TAB 1: General Settings */}
              {activeTab === 'general' && (
                <div className="space-y-6">
                  <h2 className="text-xl font-black italic text-teal-400 uppercase tracking-tighter border-b border-white/5 pb-2">1. GENERAL SYSTEM SETTINGS</h2>
                  <div className="grid md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-[9px] font-black text-slate-500 uppercase tracking-widest mb-1">Toll Plaza Name</label>
                      <input
                        type="text"
                        value={settings.general_plaza_name}
                        onChange={e => handleSaveSettingField('general_plaza_name', e.target.value)}
                        className="w-full p-4 bg-slate-900/50 border border-slate-800 focus:border-teal-500 rounded-xl outline-none text-sm text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[9px] font-black text-slate-500 uppercase tracking-widest mb-1">Support Email</label>
                      <input
                        type="email"
                        value={settings.general_support_email}
                        onChange={e => handleSaveSettingField('general_support_email', e.target.value)}
                        className="w-full p-4 bg-slate-900/50 border border-slate-800 focus:border-teal-500 rounded-xl outline-none text-sm text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[9px] font-black text-slate-500 uppercase tracking-widest mb-1">Contact Number</label>
                      <input
                        type="text"
                        value={settings.general_contact_number}
                        onChange={e => handleSaveSettingField('general_contact_number', e.target.value)}
                        className="w-full p-4 bg-slate-900/50 border border-slate-800 focus:border-teal-500 rounded-xl outline-none text-sm text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[9px] font-black text-slate-500 uppercase tracking-widest mb-1">Currency Selection</label>
                      <select
                        value={settings.general_currency}
                        onChange={e => handleSaveSettingField('general_currency', e.target.value)}
                        className="w-full p-4 bg-slate-900/50 border border-slate-800 focus:border-teal-500 rounded-xl outline-none text-sm text-white"
                      >
                        <option value="INR">INR (₹)</option>
                        <option value="USD">USD ($)</option>
                        <option value="EUR">EUR (€)</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block text-[9px] font-black text-slate-500 uppercase tracking-widest mb-1">Tollplaza Address</label>
                    <textarea
                      value={settings.general_address}
                      onChange={e => handleSaveSettingField('general_address', e.target.value)}
                      className="w-full p-4 bg-slate-900/50 border border-slate-800 focus:border-teal-500 rounded-xl outline-none text-sm text-white"
                      rows="2"
                    />
                  </div>
                </div>
              )}

              {/* TAB 2: Toll Rate Settings */}
              {activeTab === 'rates' && (
                <div className="space-y-6">
                  <h2 className="text-xl font-black italic text-teal-400 uppercase tracking-tighter border-b border-white/5 pb-2">2. DYNAMIC TOLL PRICE SETTINGS</h2>
                  <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Configure dynamic pricing tariffs for vehicles instantly updated in the database.</p>
                  
                  <div className="grid md:grid-cols-3 gap-4">
                    {localPrices.map(p => (
                      <div key={p.id || p.vehicle_type} className="p-5 bg-white/5 border border-white/5 rounded-2xl group hover:border-teal-500/30 transition-all flex flex-col justify-between">
                        <div>
                          <p className="text-xs font-black text-slate-400 uppercase tracking-widest italic">{p.vehicle_type}</p>
                          <p className="text-2xl font-black text-teal-400 italic mt-1">₹{p.base_fee}</p>
                        </div>
                        <input
                          type="number"
                          placeholder="Update Fee"
                          defaultValue={p.base_fee}
                          onBlur={e => e.target.value && handleUpdatePrice(p.vehicle_type, e.target.value)}
                          className="mt-4 w-full bg-slate-950 p-2.5 rounded-xl border border-slate-800 text-xs font-bold text-white text-center outline-none focus:border-teal-500"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* TAB 3: RFID & FASTag Settings */}
              {activeTab === 'rfid' && (
                <div className="space-y-6">
                  <h2 className="text-xl font-black italic text-teal-400 uppercase tracking-tighter border-b border-white/5 pb-2">3. RFID & FASTAG SCANNER PARAMS</h2>
                  
                  <div className="grid md:grid-cols-2 gap-6">
                    <div className="space-y-4">
                      <ToggleRow
                        label="Enable RFID Scanning"
                        desc="Coupling reader transponders for tag reading"
                        value={settings.rfid_enabled === 'true'}
                        onChange={v => handleSaveSettingField('rfid_enabled', String(v))}
                      />
                      <ToggleRow
                        label="Auto-Detect FASTag Wallets"
                        desc="Onboard guest tags with simulated balances"
                        value={settings.rfid_auto_detect === 'true'}
                        onChange={v => handleSaveSettingField('rfid_auto_detect', String(v))}
                      />
                      <ToggleRow
                        label="Auto Barrier Trigger"
                        desc="Open barriers autonomously on successful payments"
                        value={settings.rfid_auto_barrier === 'true'}
                        onChange={v => handleSaveSettingField('rfid_auto_barrier', String(v))}
                      />
                    </div>

                    {/* Simulation Widget */}
                    <div className="p-6 bg-slate-950 rounded-3xl border border-teal-500/10 flex flex-col justify-between items-center relative overflow-hidden">
                      <h4 className="text-[10px] font-black text-slate-500 uppercase tracking-widest text-center">RFID Scan Pulse Simulator</h4>
                      
                      <div className="my-6 relative w-24 h-24 flex items-center justify-center">
                        <div className={`absolute inset-0 rounded-full border border-teal-400/20 ${rfidSimulating ? 'animate-ping' : ''}`} />
                        <div className="w-16 h-16 rounded-full bg-teal-500/10 border border-teal-500/30 flex items-center justify-center text-3xl">
                          🛰️
                        </div>
                      </div>

                      <button
                        onClick={startRfidSimulation}
                        disabled={rfidSimulating}
                        className="px-6 py-2.5 bg-teal-600 hover:bg-teal-500 text-white rounded-xl text-[9px] font-black uppercase tracking-widest disabled:opacity-50"
                      >
                        {rfidSimulating ? 'SCANNING PULSE...' : 'FIRE SCANNER PULSE'}
                      </button>

                      {simulatedPlate && (
                        <p className="mt-3 text-xs font-mono tracking-widest text-teal-400 font-bold uppercase">Decoupled Plate: {simulatedPlate}</p>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 4: Toll Lane Settings */}
              {activeTab === 'lanes' && (
                <div className="space-y-6">
                  <h2 className="text-xl font-black italic text-teal-400 uppercase tracking-tighter border-b border-white/5 pb-2">4. TOLL LANE MANAGEMENT PANELS</h2>
                  <div className="space-y-4">
                    <ToggleRow
                      label="Emergency Mode Override"
                      desc="Force all barrier nodes to open instantly"
                      value={settings.lane_emergency_override === 'true'}
                      onChange={v => handleSaveSettingField('lane_emergency_override', String(v))}
                    />
                    <ToggleRow
                      label="VIP Lane Reservation"
                      desc="Enable dedicated lanes for premium/VIP passes"
                      value={settings.lane_vip_enabled === 'true'}
                      onChange={v => handleSaveSettingField('lane_vip_enabled', String(v))}
                    />
                  </div>
                  
                  <div className="grid md:grid-cols-2 gap-4 pt-4">
                    {lanes.map(l => (
                      <div key={l.id} className="p-4 bg-white/5 border border-white/5 rounded-2xl flex justify-between items-center">
                        <div>
                          <p className="font-bold text-white uppercase text-sm">Lane 0{l.lane_number}</p>
                          <p className="text-[9px] text-slate-500 uppercase tracking-wider">Flow: {l.traffic_flow}</p>
                        </div>
                        <span className={`px-3 py-1 rounded-lg text-[9px] font-black uppercase tracking-widest ${
                          l.status === 'open' ? 'text-teal-400 bg-teal-500/10' : 'text-red-400 bg-red-500/10'
                        }`}>
                          {l.status}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* TAB 5: Payment Settings */}
              {activeTab === 'payments' && (
                <div className="space-y-6">
                  <h2 className="text-xl font-black italic text-teal-400 uppercase tracking-tighter border-b border-white/5 pb-2">5. PAYMENT SETTLEMENT PROTOCOLS</h2>
                  <div className="grid md:grid-cols-2 gap-6">
                    <div className="space-y-4">
                      <ToggleRow
                        label="Enable UPI QRs"
                        desc="Accept mobile phone QR scanning receipts"
                        value={settings.payment_upi_enabled === 'true'}
                        onChange={v => handleSaveSettingField('payment_upi_enabled', String(v))}
                      />
                      <ToggleRow
                        label="Enable FastTag Wallets"
                        desc="Coupling cloud wallet accounts"
                        value={settings.payment_wallet_enabled === 'true'}
                        onChange={v => handleSaveSettingField('payment_wallet_enabled', String(v))}
                      />
                      <ToggleRow
                        label="Automatic Receipt Dispatch"
                        desc="Generate and sync PDF transaction slips"
                        value={settings.payment_auto_receipt === 'true'}
                        onChange={v => handleSaveSettingField('payment_auto_receipt', String(v))}
                      />
                    </div>
                    <div>
                      <label className="block text-[9px] font-black text-slate-500 uppercase tracking-widest mb-1.5">Government GST Percentage (%)</label>
                      <input
                        type="number"
                        value={settings.payment_gst_percent}
                        onChange={e => handleSaveSettingField('payment_gst_percent', e.target.value)}
                        className="w-full p-4 bg-slate-900/50 border border-slate-800 focus:border-teal-500 rounded-xl outline-none text-sm text-white"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 6: Camera & AI Monitoring Settings */}
              {activeTab === 'cameras' && (
                <div className="space-y-6">
                  <h2 className="text-xl font-black italic text-teal-400 uppercase tracking-tighter border-b border-white/5 pb-2">6. OPTICAL ARRAY & AI SETTINGS</h2>
                  
                  <div className="grid md:grid-cols-2 gap-6">
                    <div className="space-y-4">
                      <ToggleRow
                        label="AI ANPR Pattern Matching"
                        desc="Engage automatic plate text recognition"
                        value={settings.camera_anpr_enabled === 'true'}
                        onChange={v => handleSaveSettingField('camera_anpr_enabled', String(v))}
                      />
                      <ToggleRow
                        label="Instant Speed Detection"
                        desc="Estimate approach speeds from camera signals"
                        value={settings.camera_speed_detection === 'true'}
                        onChange={v => handleSaveSettingField('camera_speed_detection', String(v))}
                      />
                    </div>

                    <div className="p-5 bg-slate-950 border border-teal-500/10 rounded-2xl space-y-4">
                      <div>
                        <div className="flex justify-between text-[9px] font-black text-slate-500 uppercase tracking-widest mb-1">
                          <span>AI Pattern Match Confidence Threshold</span>
                          <span className="text-teal-400">{settings.camera_ai_sensitivity}%</span>
                        </div>
                        <input
                          type="range"
                          value={settings.camera_ai_sensitivity}
                          onChange={e => handleSaveSettingField('camera_ai_sensitivity', e.target.value)}
                          className="w-full h-1 bg-white/10 rounded-full appearance-none accent-teal-500 cursor-pointer"
                        />
                      </div>

                      <div>
                        <div className="flex justify-between text-[9px] font-black text-slate-500 uppercase tracking-widest mb-1">
                          <span>Motion Detection Sensitivity</span>
                          <span className="text-indigo-400">{settings.camera_motion_sensitivity}%</span>
                        </div>
                        <input
                          type="range"
                          value={settings.camera_motion_sensitivity}
                          onChange={e => handleSaveSettingField('camera_motion_sensitivity', e.target.value)}
                          className="w-full h-1 bg-white/10 rounded-full appearance-none accent-indigo-500 cursor-pointer"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 7: Alerts & Notification Settings */}
              {activeTab === 'alerts' && (
                <div className="space-y-6">
                  <h2 className="text-xl font-black italic text-teal-400 uppercase tracking-tighter border-b border-white/5 pb-2">7. REAL-TIME THREAT & INCIDENT ALERTS</h2>
                  <div className="space-y-4">
                    <ToggleRow
                      label="SMS Personnel Alerts"
                      desc="Directly dispatch threat messages to security units"
                      value={settings.alert_sms_notif === 'true'}
                      onChange={v => handleSaveSettingField('alert_sms_notif', String(v))}
                    />
                    <ToggleRow
                      label="Sound Alarm System"
                      desc="Sound local plaza siren during critical intrusions"
                      value={settings.alert_sound_alarm === 'true'}
                      onChange={v => handleSaveSettingField('alert_sound_alarm', String(v))}
                    />
                    <ToggleRow
                      label="Overspeed Detection Flags"
                      desc="Enforce automatic penalties on speeding vehicles"
                      value={settings.alert_overspeed_enabled === 'true'}
                      onChange={v => handleSaveSettingField('alert_overspeed_enabled', String(v))}
                    />
                  </div>
                </div>
              )}

              {/* TAB 8: User Role & Permission Settings */}
              {activeTab === 'permissions' && (
                <div className="space-y-6">
                  <h2 className="text-xl font-black italic text-teal-400 uppercase tracking-tighter border-b border-white/5 pb-2">8. PERSONNEL ROLE PERMISSIONS</h2>
                  
                  <div className="overflow-x-auto">
                    <table className="w-full text-left">
                      <thead>
                        <tr className="border-b border-white/5 text-[9px] font-black uppercase text-slate-500 tracking-wider">
                          <th className="p-3">Permission Code</th>
                          <th className="p-3 text-center">Super Admin</th>
                          <th className="p-3 text-center">Operator</th>
                          <th className="p-3 text-center">Security</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/5 text-xs">
                        {[
                          { key: 'manage_vehicles', label: 'Manage Vehicles' },
                          { key: 'view_reports', label: 'View Reports' },
                          { key: 'manage_lanes', label: 'Manage Lanes' },
                          { key: 'delete_transactions', label: 'Delete Logs' },
                          { key: 'edit_settings', label: 'Edit Settings' }
                        ].map(perm => (
                          <tr key={perm.key} className="hover:bg-white/5 transition-colors">
                            <td className="p-3 font-medium uppercase">{perm.label}</td>
                            <td className="p-3 text-center text-teal-400">✓</td>
                            <td className="p-3 text-center">
                              <input
                                type="checkbox"
                                checked={settings.role_permissions_operator?.[perm.key]}
                                onChange={e => {
                                  const updated = { ...settings.role_permissions_operator, [perm.key]: e.target.checked }
                                  handleSaveSettingField('role_permissions_operator', updated)
                                }}
                                className="w-4 h-4 accent-teal-500"
                              />
                            </td>
                            <td className="p-3 text-center">
                              <input
                                type="checkbox"
                                checked={settings.role_permissions_security?.[perm.key]}
                                onChange={e => {
                                  const updated = { ...settings.role_permissions_security, [perm.key]: e.target.checked }
                                  handleSaveSettingField('role_permissions_security', updated)
                                }}
                                className="w-4 h-4 accent-indigo-500"
                              />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* TAB 9: Security Settings */}
              {activeTab === 'security' && (
                <div className="space-y-6">
                  <h2 className="text-xl font-black italic text-teal-400 uppercase tracking-tighter border-b border-white/5 pb-2">9. COMMAND CRYPTONET WORKSPACE</h2>
                  <div className="grid md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-[9px] font-black text-slate-500 uppercase tracking-widest mb-1">JWT Security Token Expiry</label>
                      <input
                        type="text"
                        value={settings.security_jwt_expiry}
                        onChange={e => handleSaveSettingField('security_jwt_expiry', e.target.value)}
                        className="w-full p-4 bg-slate-900/50 border border-slate-800 focus:border-teal-500 rounded-xl outline-none text-sm text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[9px] font-black text-slate-500 uppercase tracking-widest mb-1">Failed Login Attempts Lockout</label>
                      <input
                        type="number"
                        value={settings.security_failed_login_limit}
                        onChange={e => handleSaveSettingField('security_failed_login_limit', e.target.value)}
                        className="w-full p-4 bg-slate-900/50 border border-slate-800 focus:border-teal-500 rounded-xl outline-none text-sm text-white"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-[9px] font-black text-slate-500 uppercase tracking-widest mb-1">Blocked IP Nodes Address List</label>
                    <input
                      type="text"
                      value={settings.security_ip_blocklist}
                      onChange={e => handleSaveSettingField('security_ip_blocklist', e.target.value)}
                      className="w-full p-4 bg-slate-900/50 border border-slate-800 focus:border-teal-500 rounded-xl outline-none text-sm text-white"
                    />
                  </div>
                </div>
              )}

              {/* TAB 10: Reports & Analytics Settings */}
              {activeTab === 'analytics' && (
                <div className="space-y-6">
                  <h2 className="text-xl font-black italic text-teal-400 uppercase tracking-tighter border-b border-white/5 pb-2">10. INTEGRITY LOG REPORT SETTINGS</h2>
                  <div className="space-y-4">
                    <ToggleRow
                      label="Auto-generate Daily Reports"
                      desc="E-dispatch plaza summaries at midnight"
                      value={settings.reports_daily_auto === 'true'}
                      onChange={v => handleSaveSettingField('reports_daily_auto', String(v))}
                    />
                    <ToggleRow
                      label="Weekly Revenue Analysis Charts"
                      desc="Enable predictive revenue forecasting widgets"
                      value={settings.reports_weekly_revenue === 'true'}
                      onChange={v => handleSaveSettingField('reports_weekly_revenue', String(v))}
                    />
                  </div>
                </div>
              )}

              {/* TAB 11: Backup & Database Settings */}
              {activeTab === 'backup' && (
                <div className="space-y-6">
                  <h2 className="text-xl font-black italic text-teal-400 uppercase tracking-tighter border-b border-white/5 pb-2">11. DBMS DATABASE INTEGRITY & SNAPSHOTS</h2>
                  
                  <div className="grid md:grid-cols-2 gap-6">
                    <div className="p-6 bg-slate-950 border border-teal-500/10 rounded-2xl flex flex-col justify-between">
                      <div>
                        <h4 className="font-bold text-white uppercase text-sm">Create Snapshot</h4>
                        <p className="text-[9px] text-slate-500 uppercase mt-1">Archive the full MySQL schema & trans tables.</p>
                      </div>
                      <button
                        onClick={triggerManualBackup}
                        className="mt-6 py-3.5 bg-teal-600/20 hover:bg-teal-600 text-teal-400 hover:text-white rounded-xl text-[10px] font-black uppercase tracking-widest border border-teal-500/30 transition-all"
                      >
                        BACKUP DBMS STACKS
                      </button>
                    </div>

                    <div className="p-6 bg-slate-950 border border-teal-500/10 rounded-2xl flex items-center justify-between">
                      <div>
                        <h4 className="font-bold text-white uppercase text-sm">DBMS Health Node</h4>
                        <p className="text-[9px] text-slate-500 uppercase mt-1">Database connection stability status.</p>
                      </div>
                      <span className="text-4xl font-black text-teal-400 italic">{settings.backup_db_health}%</span>
                    </div>
                  </div>

                  <div className="space-y-2 pt-4">
                    <p className="text-[9px] font-black text-slate-500 uppercase tracking-widest italic">Archived Snapshots Logs</p>
                    <div className="space-y-2">
                      {backups.slice(0, 3).map(b => (
                        <div key={b.id} className="flex justify-between items-center p-4 bg-white/5 rounded-2xl border border-white/5 text-xs">
                          <span className="font-mono text-slate-300 font-bold">{new Date(b.created_at).toLocaleDateString()}</span>
                          <span className="text-slate-500 font-mono">{b.backup_size}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 12: Theme Customization */}
              {activeTab === 'theme' && (
                <div className="space-y-6">
                  <h2 className="text-xl font-black italic text-teal-400 uppercase tracking-tighter border-b border-white/5 pb-2">12. INTERFACE GRAPHICAL TUNING</h2>
                  <div className="grid md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-[9px] font-black text-slate-500 uppercase tracking-widest mb-1.5">Command Accent Glow Color</label>
                      <div className="flex gap-3 items-center">
                        <input
                          type="color"
                          value={settings.theme_accent_color}
                          onChange={e => handleSaveSettingField('theme_accent_color', e.target.value)}
                          className="w-12 h-12 bg-transparent border-0 outline-none cursor-pointer"
                        />
                        <span className="font-mono font-bold text-teal-400 tracking-wider text-sm uppercase">{accentColor}</span>
                      </div>
                    </div>
                    <div>
                      <label className="block text-[9px] font-black text-slate-500 uppercase tracking-widest mb-1.5">Workspace Font Scaling</label>
                      <select
                        value={settings.theme_font_size}
                        onChange={e => handleSaveSettingField('theme_font_size', e.target.value)}
                        className="w-full p-4 bg-slate-900/50 border border-slate-800 focus:border-teal-500 rounded-xl outline-none text-white text-sm"
                      >
                        <option value="small">Standard Matrix Size (85%)</option>
                        <option value="medium">Default (100%)</option>
                        <option value="large">Elevated (120%)</option>
                      </select>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 13: AI Smart Features */}
              {activeTab === 'ai' && (
                <div className="space-y-6">
                  <h2 className="text-xl font-black italic text-teal-400 uppercase tracking-tighter border-b border-white/5 pb-2">13. NEURAL AI COMMAND MODULES</h2>
                  <div className="space-y-4">
                    <ToggleRow
                      label="AI Congestion Warning System"
                      desc="Auto-alert traffic units if vehicle queues increase"
                      value={settings.ai_congestion_warning === 'true'}
                      onChange={v => handleSaveSettingField('ai_congestion_warning', String(v))}
                    />
                    <ToggleRow
                      label="Smart Lane Recommendations"
                      desc="Direct incoming vehicles to best lane autonomously"
                      value={settings.ai_smart_lane_recommend === 'true'}
                      onChange={v => handleSaveSettingField('ai_smart_lane_recommend', String(v))}
                    />
                    <ToggleRow
                      label="Neural Fraud Alerts"
                      desc="Match blacklists and duplicate plates in milliseconds"
                      value={settings.ai_fraud_detection === 'true'}
                      onChange={v => handleSaveSettingField('ai_fraud_detection', String(v))}
                    />
                  </div>
                </div>
              )}

            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </motion.div>
  )
}

function ToggleRow({ label, desc, value, onChange }) {
  return (
    <div className="flex justify-between items-center p-4 bg-white/5 border border-white/5 rounded-2xl hover:bg-white/[0.08] transition-all group">
      <div className="flex-1 pr-4">
        <h4 className="text-sm font-black text-white uppercase italic group-hover:text-teal-400 transition-colors">{label}</h4>
        <p className="text-[8px] text-slate-500 font-black uppercase tracking-widest mt-0.5">{desc}</p>
      </div>
      <button
        onClick={() => onChange(!value)}
        className={`w-12 h-7 rounded-full p-1 transition-all ${
          value ? 'bg-teal-600/80 shadow-[0_0_15px_rgba(20,184,166,0.3)] border border-teal-400' : 'bg-slate-800 border border-slate-700'
        }`}
      >
        <motion.div
          animate={{ x: value ? 20 : 0 }}
          className="w-4 h-4 bg-white rounded-full shadow-lg"
        />
      </button>
    </div>
  )
}

function LoadingScreen() {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-[#070b13]">
      <motion.div
        animate={{ rotate: 360 }}
        transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
        className="w-16 h-16 border-4 border-teal-500 border-t-transparent rounded-full mb-4 shadow-[0_0_20px_rgba(20,184,166,0.3)]"
      />
      <motion.p
        animate={{ opacity: [0.5, 1, 0.5] }}
        transition={{ duration: 1.5, repeat: Infinity }}
        className="text-teal-400 font-mono tracking-widest uppercase text-sm"
      >
        INITIALIZING SETTINGS PARAMETERS MAINFRAME...
      </motion.p>
    </div>
  )
}
