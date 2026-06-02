import { useState, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import api from '../api/axios'
import { Chart, registerables } from 'chart.js'
import { Bar, Line, Doughnut } from 'react-chartjs-2'
import { toast } from 'react-hot-toast'
import WeatherWidget from '../components/WeatherWidget'
import SystemHealth from '../components/SystemHealth'
import LiveTicker from '../components/LiveTicker'

Chart.register(...registerables)

import { useLiveSystem } from '../contexts/LiveSystemContext'

export default function Dashboard() {
  const { revenue, activeTransactions, refreshSystemData } = useLiveSystem()
  const [stats, setStats] = useState(null)
  const [hourlyData, setHourlyData] = useState(null)
  const [lowBalanceWallets, setLowBalanceWallets] = useState([])
  const [isEmergencyMode, setIsEmergencyMode] = useState(false)

  const fetchData = useCallback(async () => {
    try {
      const [statsRes, trafficRes] = await Promise.all([
        api.get('/dashboard/stats'),
        api.get('/traffic/analytics')
      ])
      setStats(statsRes.data)
      if (trafficRes.data.hourlyFlow) {
        setHourlyData({
          labels: trafficRes.data.hourlyFlow.map(h => `${h.hour}:00`),
          datasets: [{
            label: 'Vehicles/Hour',
            data: trafficRes.data.hourlyFlow.map(h => h.count),
            borderColor: '#3b82f6',
            backgroundColor: 'rgba(59, 130, 246, 0.1)',
            fill: true,
            tension: 0.4
          }]
        })
      }
      
      const lowBalanceRes = await api.get('/wallet/low-balance')
      setLowBalanceWallets(lowBalanceRes.data)
    } catch (err) {
      console.error('Failed to fetch data', err)
    }
  }, [])

  useEffect(() => {
    fetchData()
    // System data is now refreshed via LiveSystemContext, 
    // but we can keep a backup slow poll for secondary stats
    const interval = setInterval(fetchData, 60000)
    return () => clearInterval(interval)
  }, [fetchData])

  const toggleEmergencyMode = () => {
    const newState = !isEmergencyMode
    setIsEmergencyMode(newState)
    if (newState) {
      toast.error('⚠️ EMERGENCY MODE ACTIVATED: ALL LANES OPENING', {
        duration: 5000,
        position: 'top-center',
        style: { background: '#ef4444', color: '#fff', fontWeight: 'bold' }
      })
      // Mock API call to open all lanes
    } else {
      toast.success('System normalized. Resuming standard protocols.')
    }
  }

  const handleExport = () => {
    if (!stats) return
    const data = `TollPlaza AI - Dashboard Report\nGenerated: ${new Date().toLocaleString()}\n\n` +
      `Total Revenue: ₹${stats.totalRevenue}\nVehicle Count: ${stats.vehicleCount}\n` +
      `Active Lanes: ${stats.activeLanes}\nDaily Transactions: ${stats.dailyTransactions}\n`

    const blob = new Blob([data], { type: 'text/plain' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `tollplaza-report-${Date.now()}.txt`
    a.click()
    URL.revokeObjectURL(url)
    toast.success('Report exported!')
  }

  if (!stats) return <LoadingScreen />

  const laneData = {
    labels: stats.laneStatus.map(l => `Lane ${l.lane_number}`),
    datasets: [{
      label: 'Vehicles',
      data: stats.laneStatus.map(l => l.vehicle_count),
      backgroundColor: stats.laneStatus.map(l => l.status === 'open' ? '#3b82f6' : '#ef4444')
    }]
  }

  const vehicleTypeData = {
    labels: stats.vehicleTypes.map(v => v.vehicle_type),
    datasets: [{
      data: stats.vehicleTypes.map(v => v.count),
      backgroundColor: ['#3b82f6', '#8b5cf6', '#10b981', '#f59e0b', '#ef4444']
    }]
  }

  const lineOptions = {
    responsive: true,
    plugins: { legend: { labels: { color: '#f8fafc' } } },
    scales: {
      x: { ticks: { color: '#94a3b8' }, grid: { color: 'rgba(148, 163, 184, 0.1)' } },
      y: { ticks: { color: '#94a3b8' }, grid: { color: 'rgba(148, 163, 184, 0.1)' } }
    }
  }

  const barOptions = {
    responsive: true,
    plugins: { legend: { labels: { color: '#f8fafc' } } },
    scales: {
      x: { ticks: { color: '#94a3b8' }, grid: { color: 'rgba(148, 163, 184, 0.1)' } },
      y: { ticks: { color: '#94a3b8' }, grid: { color: 'rgba(148, 163, 184, 0.1)' } }
    }
  }

  const doughnutOptions = {
    responsive: true,
    plugins: { legend: { labels: { color: '#f8fafc' } } }
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className={`min-h-screen p-8 transition-colors duration-500 ${isEmergencyMode ? 'bg-red-950/20' : ''}`}
    >
      <div className={`fixed inset-0 pointer-events-none transition-opacity duration-500 border-[20px] border-red-500/20 z-40 ${isEmergencyMode ? 'opacity-100' : 'opacity-0'}`} />

      {/* Header */}
      <div className="flex justify-between items-center mb-8 flex-wrap gap-4 relative z-10">
        <div>
          <motion.h1
            className={`text-4xl font-bold ${isEmergencyMode ? 'text-red-500' : 'gradient-text'}`}
            animate={{ backgroundPosition: isEmergencyMode ? '0% 0%' : ['0% 50%', '100% 50%', '0% 50%'] }}
            transition={{ duration: 5, repeat: Infinity }}
            style={{ backgroundSize: '200% 200%' }}
          >
            {isEmergencyMode ? '🚨 EMERGENCY COMMAND' : '🚀 Dashboard'}
          </motion.h1>
          <p className="text-slate-400 text-sm tracking-widest uppercase mt-1">Sector 7 Control Terminal</p>
        </div>
        
        <div className="flex items-center gap-4">
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={toggleEmergencyMode}
            className={`px-6 py-3 rounded-xl font-bold flex items-center gap-2 transition-all ${
              isEmergencyMode 
                ? 'bg-red-600 text-white shadow-[0_0_20px_rgba(239,68,68,0.5)]' 
                : 'glass text-red-400 hover:bg-red-500/10 border-red-500/30'
            }`}
          >
            {isEmergencyMode ? '⚠️ DISABLE ALERT' : '🚨 EMERGENCY'}
          </motion.button>
          
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={handleExport}
            className="px-6 py-3 glass hover:bg-slate-800/50 rounded-xl flex items-center gap-2"
          >
            📥 Export
          </motion.button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-4 gap-6 mb-8 responsive-grid-4 relative z-10">
        {[
          { label: 'Total Revenue', value: `₹${revenue}`, icon: '💰', color: 'from-green-500 to-emerald-500' },
          { label: 'Vehicles', value: stats.vehicleCount, icon: '🚗', color: 'from-blue-500 to-cyan-500' },
          { label: 'Active Lanes', value: stats.activeLanes, icon: '🛣️', color: 'from-purple-500 to-pink-500' },
          { label: "Today's Transactions", value: stats.dailyTransactions, icon: '📊', color: 'from-orange-500 to-yellow-500' }
        ].map((stat, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            whileHover={{ scale: 1.05, y: -5 }}
            className={`glass-premium p-6 rounded-2xl relative overflow-hidden ${isEmergencyMode ? 'emergency-pulse border-red-500/50' : ''}`}
          >
            <div className={`absolute inset-0 bg-gradient-to-br ${stat.color} opacity-5`} />
            <div className="relative z-10">
              <div className="text-3xl mb-2">{stat.icon}</div>
              <div className="text-3xl font-bold text-white">{stat.value}</div>
              <div className="text-slate-400 mt-1 uppercase text-sm tracking-widest">{stat.label}</div>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Widgets Section */}
      <div className="grid grid-cols-3 gap-6 mb-8 responsive-grid-3 relative z-10">
        <WeatherWidget />
        <SystemHealth />
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-premium p-6 rounded-2xl relative overflow-hidden"
        >
          <div className="absolute inset-0 bg-gradient-to-br from-purple-500/5 to-pink-500/5" />
          <div className="relative z-10">
            <h3 className="text-lg font-bold mb-4 uppercase text-sm tracking-widest text-slate-400">Quick Commands</h3>
            <div className="grid grid-cols-2 gap-2">
              {[
                { label: '📸 Plate Scan', action: () => window.location.href = '/anpr' },
                { label: '📹 Monitor', action: () => window.location.href = '/cctv' },
                { label: '🧠 AI Logic', action: () => window.location.href = '/traffic' },
                { label: '🚨 Alerts', action: () => window.location.href = '/alerts' },
              ].map((item, i) => (
                <motion.button
                  key={i}
                  whileHover={{ scale: 1.02, backgroundColor: 'rgba(59, 130, 246, 0.1)' }}
                  onClick={item.action}
                  className="px-3 py-3 bg-slate-800/30 border border-slate-700/50 rounded-lg text-sm font-bold transition uppercase tracking-tighter"
                >
                  {item.label}
                </motion.button>
              ))}
            </div>
          </div>
        </motion.div>
      </div>

      {/* Futuristic Low Balance Alert Panel */}
      <AnimatePresence>
        {lowBalanceWallets.length > 0 && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="mb-8 relative z-10"
          >
            <div className="glass-premium p-6 rounded-3xl border border-red-500/30 shadow-[0_0_40px_rgba(239,68,68,0.1)] overflow-hidden">
               <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-red-600 via-orange-500 to-red-600 animate-pulse" />
               
               <div className="flex justify-between items-center mb-6">
                  <div className="flex items-center gap-3">
                     <span className="text-2xl animate-bounce">⚠️</span>
                     <div>
                        <h3 className="text-lg font-black text-red-500 uppercase tracking-tighter">Critical Balance Alerts</h3>
                        <p className="text-sm text-slate-500 font-bold uppercase tracking-widest">Action Required: Priority Recharge</p>
                     </div>
                  </div>
                  <button 
                    onClick={() => setLowBalanceWallets([])}
                    className="text-slate-500 hover:text-white transition-colors"
                  >
                    Dismiss All
                  </button>
               </div>

               <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {lowBalanceWallets.map((wallet, i) => (
                    <motion.div
                      key={wallet.id}
                      initial={{ x: -20, opacity: 0 }}
                      animate={{ x: 0, opacity: 1 }}
                      transition={{ delay: i * 0.1 }}
                      className="bg-black/40 border border-red-500/20 p-4 rounded-2xl flex justify-between items-center group hover:border-red-500 transition-all"
                    >
                       <div>
                          <p className="text-sm font-black font-mono text-white">{wallet.vehicle_number}</p>
                          <p className="text-sm text-slate-500 font-bold uppercase">{wallet.owner_name}</p>
                       </div>
                       <div className="text-right">
                          <p className="text-lg font-black text-red-500">₹{wallet.balance}</p>
                          <button 
                            onClick={() => window.location.href = '/wallet'}
                            className="text-sm font-black text-blue-400 uppercase tracking-widest hover:underline"
                          >
                            Recharge Now
                          </button>
                       </div>
                    </motion.div>
                  ))}
               </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Charts Section */}
      <div className="grid grid-cols-2 gap-6 responsive-grid-2 mb-20 relative z-10">
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          className="glass p-6 rounded-2xl"
        >
          <h3 className="text-lg font-bold mb-4 uppercase text-sm tracking-widest text-slate-400">📈 Traffic Analysis</h3>
          {hourlyData && <Line data={hourlyData} options={lineOptions} />}
        </motion.div>

        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          className="glass p-6 rounded-2xl"
        >
          <h3 className="text-lg font-bold mb-4 uppercase text-sm tracking-widest text-slate-400">🚦 Lane Performance</h3>
          <Bar data={laneData} options={barOptions} />
        </motion.div>
      </div>

      {/* Live Activity Stream */}
      <div className="mb-20 relative z-10">
         <div className="glass-premium p-8 rounded-[40px] border border-white/5 relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-br from-blue-500/5 to-purple-500/5" />
            <div className="flex justify-between items-center mb-8">
               <div>
                  <h3 className="text-lg font-black text-white uppercase tracking-tighter italic">Live Activity Stream</h3>
                  <p className="text-sm text-slate-500 font-bold uppercase tracking-widest">Neural Sync Active | Latency: 12ms</p>
               </div>
               <div className="flex items-center gap-2">
                  <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                  <span className="text-sm font-black text-green-500 uppercase tracking-widest">Connected</span>
               </div>
            </div>

            <div className="space-y-3">
               <AnimatePresence mode="popLayout">
                  {activeTransactions.length === 0 ? (
                    <p className="text-center py-10 text-slate-600 font-bold uppercase text-sm tracking-[0.3em]">Waiting for traffic flow...</p>
                  ) : (
                    activeTransactions.map((tx, i) => (
                      <motion.div
                        key={tx.id}
                        initial={{ opacity: 0, y: -20, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.95 }}
                        className="bg-black/20 border border-white/5 p-4 rounded-2xl flex justify-between items-center hover:bg-white/5 transition-all group"
                      >
                         <div className="flex items-center gap-4">
                            <div className="w-12 h-12 glass rounded-xl flex items-center justify-center text-2xl group-hover:scale-110 transition-transform">
                               {tx.vehicle_type === 'bike' ? '🏍️' : tx.vehicle_type === 'car' ? '🚗' : tx.vehicle_type === 'bus' ? '🚌' : '🚚'}
                            </div>
                            <div>
                               <p className="text-sm font-black font-mono text-white">{tx.vehicle_number}</p>
                               <p className="text-sm text-slate-500 font-bold uppercase tracking-widest">Lane {tx.lane_number} | {tx.payment_method?.toUpperCase()}</p>
                            </div>
                         </div>
                         <div className="text-right">
                            <p className="text-lg font-black text-blue-400 italic">₹{tx.amount}</p>
                            <p className="text-sm text-slate-600 font-bold uppercase">{new Date(tx.transaction_time).toLocaleTimeString()}</p>
                         </div>
                      </motion.div>
                    ))
                  )}
               </AnimatePresence>
            </div>
         </div>
      </div>

      <LiveTicker />
    </motion.div>
  )
}

function LoadingScreen() {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-[#0a0e1a]">
      <motion.div
        animate={{ rotate: 360 }}
        transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
        className="w-16 h-16 border-4 border-blue-500 border-t-transparent rounded-full mb-4 shadow-[0_0_20px_rgba(59,130,246,0.3)]"
      />
      <motion.p
        animate={{ opacity: [0.5, 1, 0.5] }}
        transition={{ duration: 1.5, repeat: Infinity }}
        className="text-blue-500 font-mono tracking-widest uppercase text-sm"
      >
        Initializing Dashboard...
      </motion.p>
    </div>
  )
}
