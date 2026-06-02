import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import api from '../api/axios'
import { toast } from 'react-hot-toast'

export default function Alerts() {
  const [cameras, setCameras] = useState([])
  const [alerts, setAlerts] = useState([])
  const [showAddModal, setShowAddModal] = useState(false)
  const [form, setForm] = useState({
    alert_type: 'speeding', vehicle_id: '', camera_id: '', description: '', severity: 'medium'
  })

  useEffect(() => { fetchData() }, [])

  const fetchData = async () => {
    try {
      const [camRes, alertRes] = await Promise.all([
        api.get('/cameras'),
        api.get('/alerts')
      ])
      setCameras(camRes.data)
      setAlerts(alertRes.data)
    } catch (err) {
      toast.error('Failed to fetch data')
    }
  }

  const toggleCamera = async (cam) => {
    const newStatus = cam.status === 'active' ? 'inactive' : 'active'
    try {
      await api.put(`/cameras/${cam.id}/status`, { status: newStatus })
      toast.success(`Camera ${cam.camera_id} ${newStatus}`)
      fetchData()
    } catch (err) {
      toast.error('Error updating camera')
    }
  }

  const resolveAlert = async (id) => {
    try {
      await api.put(`/alerts/${id}/status`, { status: 'resolved' })
      toast.success('Alert resolved!')
      fetchData()
    } catch (err) {
      toast.error('Error resolving alert')
    }
  }

  const handleAddAlert = async (e) => {
    e.preventDefault()
    try {
      await api.post('/alerts', form)
      toast.success('Alert added!')
      setShowAddModal(false)
      setForm({ alert_type: 'speeding', vehicle_id: '', camera_id: '', description: '', severity: 'medium' })
      fetchData()
    } catch (err) {
      toast.error('Error adding alert')
    }
  }

  const getSeverityColor = (severity) => {
    switch(severity) {
      case 'critical': return { bg: 'bg-red-500/20', text: 'text-red-400', bar: 'bg-red-500' }
      case 'high': return { bg: 'bg-orange-500/20', text: 'text-orange-400', bar: 'bg-orange-500' }
      case 'medium': return { bg: 'bg-yellow-500/20', text: 'text-yellow-400', bar: 'bg-yellow-500' }
      case 'low': return { bg: 'bg-green-500/20', text: 'text-green-400', bar: 'bg-green-500' }
      default: return { bg: 'bg-slate-500/20', text: 'text-slate-400', bar: 'bg-slate-500' }
    }
  }

  const getAlertIcon = (type) => {
    switch(type) {
      case 'speeding': return '🚀'
      case 'suspicious': return '🚨'
      case 'no_payment': return '💳'
      case 'emergency': return '🚑'
      case 'anpr_mismatch': return '🔍'
      default: return '⚠️'
    }
  }

  const activeAlerts = alerts.filter(a => a.status === 'active')
  const resolvedAlerts = alerts.filter(a => a.status === 'resolved')

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="p-8 responsive-padding"
    >
      <div className="flex justify-between items-center mb-8 flex-wrap gap-4">
        <motion.h1
          className="text-4xl font-bold gradient-text"
          animate={{ backgroundPosition: ['0%', '100%'] }}
          transition={{ duration: 3, repeat: Infinity, repeatType: 'reverse' }}
          style={{ backgroundSize: '200% 200%' }}
        >
          🚨 Alert System
        </motion.h1>
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => setShowAddModal(true)}
          className="px-6 py-3 bg-gradient-to-r from-red-600 to-pink-600 hover:from-red-700 hover:to-pink-700 rounded-xl font-semibold"
        >
          + Add Alert
        </motion.button>
      </div>

      {/* Alert Summary Cards */}
      <div className="grid grid-cols-4 gap-6 mb-8 responsive-grid-4">
        {[
          { label: 'Active Alerts', value: activeAlerts.length, icon: '🚨', color: 'from-red-500 to-pink-500' },
          { label: 'Critical', value: activeAlerts.filter(a => a.severity === 'critical').length, icon: '🔴', color: 'from-red-600 to-red-800' },
          { label: 'Resolved', value: resolvedAlerts.length, icon: '✅', color: 'from-green-500 to-emerald-500' },
          { label: 'Total Cameras', value: cameras.length, icon: '📹', color: 'from-blue-500 to-cyan-500' }
        ].map((stat, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            whileHover={{ scale: 1.05, y: -4 }}
            className="glass p-6 rounded-2xl relative overflow-hidden"
          >
            <div className={`absolute inset-0 bg-gradient-to-br ${stat.color} opacity-5`} />
            <div className="relative z-10">
              <div className="text-3xl mb-2">{stat.icon}</div>
              <div className="text-3xl font-bold text-white">{stat.value}</div>
              <div className="text-slate-400 mt-1">{stat.label}</div>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Camera Status Grid */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className="mb-8"
      >
        <h2 className="text-2xl font-semibold mb-4">📹 Camera Status</h2>
        <div className="grid grid-cols-3 gap-4 responsive-grid-3">
          {cameras.map((cam, i) => (
            <motion.div
              key={cam.id}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: i * 0.05 }}
              whileHover={{ scale: 1.02 }}
              className={`glass p-4 rounded-xl border-l-4 ${
                cam.status === 'active' ? 'border-green-500' : 'border-red-500'
              }`}
            >
              <div className="flex justify-between items-center mb-2">
                <div className="flex items-center gap-2">
                  <span className="text-xl">📹</span>
                  <div>
                    <h3 className="font-bold text-sm">{cam.camera_id}</h3>
                    <p className="text-sm text-slate-400">{cam.location}</p>
                  </div>
                </div>
                <span className={`px-2 py-1 rounded text-sm ${
                  cam.status === 'active' ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'
                }`}>
                  {cam.status}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-slate-500 capitalize">{cam.camera_type}</span>
                <button
                  onClick={() => toggleCamera(cam)}
                  className={`px-3 py-1 rounded-lg text-sm ${
                    cam.status === 'active'
                      ? 'bg-red-500/20 text-red-400 hover:bg-red-500/30'
                      : 'bg-green-500/20 text-green-400 hover:bg-green-500/30'
                  }`}
                >
                  {cam.status === 'active' ? 'Deactivate' : 'Activate'}
                </button>
              </div>
            </motion.div>
          ))}
        </div>
      </motion.div>

      {/* Active Alerts */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
        className="mb-8"
      >
        <h2 className="text-2xl font-semibold mb-4">🚨 Active Alerts</h2>
        <div className="glass rounded-2xl overflow-hidden">
          {activeAlerts.length === 0 ? (
            <div className="p-8 text-center text-slate-400">
              <p className="text-4xl mb-2">✅</p>
              <p>No active alerts</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-700/50">
              {activeAlerts.map((alert, i) => {
                const colors = getSeverityColor(alert.severity)
                return (
                  <motion.div
                    key={alert.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.05 }}
                    className={`p-4 hover:bg-slate-800/30 transition ${colors.bg}`}
                  >
                    <div className="flex items-start justify-between flex-wrap gap-2">
                      <div className="flex items-start gap-3">
                        <span className="text-2xl">{getAlertIcon(alert.alert_type)}</span>
                        <div>
                          <div className="flex items-center gap-2">
                            <h4 className="font-bold capitalize">{alert.alert_type.replace('_', ' ')}</h4>
                            <span className={`px-2 py-1 rounded text-sm ${colors.text} ${colors.bg}`}>
                              {alert.severity}
                            </span>
                          </div>
                          <p className="text-sm text-slate-300 mt-1">{alert.description}</p>
                          <div className="flex gap-4 mt-2 text-sm text-slate-500">
                            <span>🚗 {alert.vehicle_number || 'Unknown'}</span>
                            <span>📹 {alert.camera_id || 'N/A'}</span>
                            <span>🕐 {new Date(alert.created_at).toLocaleString()}</span>
                          </div>
                        </div>
                      </div>
                      <motion.button
                        whileHover={{ scale: 1.1 }}
                        whileTap={{ scale: 0.9 }}
                        onClick={() => resolveAlert(alert.id)}
                        className="px-4 py-2 bg-green-500/20 text-green-400 rounded-lg text-sm hover:bg-green-500/30"
                      >
                        ✅ Resolve
                      </motion.button>
                    </div>
                  </motion.div>
                )
              })}
            </div>
          )}
        </div>
      </motion.div>

      {/* Resolved Alerts */}
      {resolvedAlerts.length > 0 && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.6 }}
        >
          <h2 className="text-2xl font-semibold mb-4">✅ Resolved Alerts</h2>
          <div className="glass rounded-2xl overflow-hidden">
            <table className="w-full min-w-800">
              <thead className="bg-slate-800/50">
                <tr>
                  {['Type', 'Vehicle', 'Camera', 'Description', 'Severity', 'Status'].map(h => (
                    <th key={h} className="px-6 py-4 text-left text-sm font-semibold">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {resolvedAlerts.map((alert, i) => (
                  <motion.tr
                    key={alert.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: i * 0.03 }}
                    className="border-t border-slate-700/50 hover:bg-slate-800/20"
                  >
                    <td className="px-6 py-4">
                      <span className="capitalize">{alert.alert_type.replace('_', ' ')}</span>
                    </td>
                    <td className="px-6 py-4">{alert.vehicle_number || '-'}</td>
                    <td className="px-6 py-4">{alert.camera_id || '-'}</td>
                    <td className="px-6 py-4 text-sm text-slate-300">{alert.description}</td>
                    <td className="px-6 py-4">
                      <span className={`px-2 py-1 rounded text-sm ${getSeverityColor(alert.severity).bg} ${getSeverityColor(alert.severity).text}`}>
                        {alert.severity}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span className="px-2 py-1 rounded text-sm bg-green-500/20 text-green-400">
                        resolved
                      </span>
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        </motion.div>
      )}

      {/* Add Alert Modal */}
      <AnimatePresence>
        {showAddModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4"
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              className="glass p-8 rounded-2xl w-full max-w-md"
            >
              <h2 className="text-2xl font-bold mb-6">🚨 Add New Alert</h2>
              <form onSubmit={handleAddAlert} className="space-y-4">
                <select
                  value={form.alert_type}
                  onChange={e => setForm({...form, alert_type: e.target.value})}
                  className="w-full p-3 bg-slate-800/50 border border-slate-700 rounded-lg"
                >
                  <option value="speeding">🚀 Speeding</option>
                  <option value="suspicious">🚨 Suspicious</option>
                  <option value="no_payment">💳 No Payment</option>
                  <option value="emergency">🚑 Emergency</option>
                  <option value="anpr_mismatch">🔍 ANPR Mismatch</option>
                </select>

                <select
                  value={form.severity}
                  onChange={e => setForm({...form, severity: e.target.value})}
                  className="w-full p-3 bg-slate-800/50 border border-slate-700 rounded-lg"
                >
                  <option value="low">🟢 Low</option>
                  <option value="medium">🟡 Medium</option>
                  <option value="high">🟠 High</option>
                  <option value="critical">🔴 Critical</option>
                </select>

                <input
                  type="text"
                  placeholder="Vehicle ID (optional)"
                  value={form.vehicle_id}
                  onChange={e => setForm({...form, vehicle_id: e.target.value})}
                  className="w-full p-3 bg-slate-800/50 border border-slate-700 rounded-lg"
                />

                <input
                  type="text"
                  placeholder="Camera ID (optional)"
                  value={form.camera_id}
                  onChange={e => setForm({...form, camera_id: e.target.value})}
                  className="w-full p-3 bg-slate-800/50 border border-slate-700 rounded-lg"
                />

                <textarea
                  placeholder="Description"
                  value={form.description}
                  onChange={e => setForm({...form, description: e.target.value})}
                  required
                  className="w-full p-3 bg-slate-800/50 border border-slate-700 rounded-lg h-24 resize-none"
                />

                <div className="flex gap-4 pt-4">
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    type="submit"
                    className="flex-1 py-3 bg-gradient-to-r from-red-600 to-pink-600 hover:from-red-700 hover:to-pink-700 rounded-xl font-semibold"
                  >
                    Add Alert
                  </motion.button>
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    type="button"
                    onClick={() => setShowAddModal(false)}
                    className="flex-1 py-3 bg-slate-700 hover:bg-slate-600 rounded-xl"
                  >
                    Cancel
                  </motion.button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}


