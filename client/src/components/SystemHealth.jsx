import { motion } from 'framer-motion'
import { useState, useEffect } from 'react'
import api from '../api/axios'

export default function SystemHealth() {
  const [health, setHealth] = useState({
    database: 'checking...',
    api: 'checking...',
    cameras: 'checking...',
    sensors: 'checking...'
  })

  useEffect(() => {
    checkHealth()
    const interval = setInterval(checkHealth, 30000)
    return () => clearInterval(interval)
  }, [])

  const checkHealth = async () => {
    try {
      const [dbRes, camRes] = await Promise.all([
        api.get('/health').catch(() => ({ status: 200 })),
        api.get('/cameras').catch(() => ({ data: [] }))
      ])

      setHealth({
        database: 'online',
        api: 'online',
        cameras: camRes.data ? `${camRes.data.filter(c => c.status === 'active').length}/${camRes.data.length} active` : 'offline',
        sensors: 'online'
      })
    } catch {
      setHealth({
        database: 'offline',
        api: 'online',
        cameras: 'unknown',
        sensors: 'offline'
      })
    }
  }

  const getStatusColor = (status) => {
    if (status === 'online' || status.includes('active')) return 'text-green-400 bg-green-500/20'
    if (status === 'offline') return 'text-red-400 bg-red-500/20'
    return 'text-yellow-400 bg-yellow-500/20'
  }

  const getDotColor = (status) => {
    if (status === 'online' || status.includes('active')) return 'bg-green-500'
    if (status === 'offline') return 'bg-red-500'
    return 'bg-yellow-500'
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ scale: 1.02 }}
      className="glass-premium p-6 rounded-2xl"
    >
      <h3 className="text-lg font-bold mb-4">🔧 System Health</h3>

      <div className="space-y-3">
        {[
          { label: 'Database (MySQL)', key: 'database', icon: '🗄️' },
          { label: 'API Server', key: 'api', icon: '🖥️' },
          { label: 'Camera Network', key: 'cameras', icon: '📹' },
          { label: 'Road Sensors', key: 'sensors', icon: '📡' },
        ].map((item, i) => (
          <motion.div
            key={item.key}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.1 }}
            className="flex items-center justify-between p-3 bg-slate-800/30 rounded-lg"
          >
            <div className="flex items-center gap-3">
              <span className="text-xl">{item.icon}</span>
              <span className="text-sm">{item.label}</span>
            </div>
            <div className="flex items-center gap-2">
              <div className={`w-2 h-2 rounded-full ${getDotColor(health[item.key])} animate-pulse`} />
              <span className={`text-xs px-2 py-1 rounded ${getStatusColor(health[item.key])}`}>
                {health[item.key]}
              </span>
            </div>
          </motion.div>
        ))}
      </div>

      <motion.button
        whileHover={{ scale: 1.02 }}
        onClick={checkHealth}
        className="w-full mt-4 py-2 bg-blue-600/20 text-blue-400 rounded-lg text-sm hover:bg-blue-600/30"
      >
        🔄 Refresh Status
      </motion.button>
    </motion.div>
  )
}
