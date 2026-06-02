import { useState, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import api from '../api/axios'
import { Chart, registerables } from 'chart.js'
import { Bar, Line, Doughnut } from 'react-chartjs-2'
import { toast } from 'react-hot-toast'
import WeatherWidget from '../components/WeatherWidget'
import SystemHealth from '../components/SystemHealth'
import LiveTicker from '../components/LiveTicker'
import { useLiveSystem } from '../contexts/LiveSystemContext'

Chart.register(...registerables)

export default function AdminDashboard() {
  const { revenue, activeTransactions, refreshSystemData } = useLiveSystem()
  const [stats, setStats] = useState(null)
  const [hourlyData, setHourlyData] = useState(null)
  const [lowBalanceWallets, setLowBalanceWallets] = useState([])
  const [isEmergencyMode, setIsEmergencyMode] = useState(false)
  const [activeTab, setActiveTab] = useState('overview') // 'overview', 'lanes', 'operators', 'alerts'
  
  // Lane Management State
  const [lanes, setLanes] = useState([])
  const [editingLane, setEditingLane] = useState(null)
  const [laneFormData, setLaneFormData] = useState({ lane_number: '', status: 'open', traffic_flow: 'low' })

  // Operator Management State
  const [operators, setOperators] = useState([])
  const [operatorFormData, setOperatorFormData] = useState({ name: '', username: '', email: '', password: '' })
  const [opLoading, setOpLoading] = useState(false)

  // Alerts & Camera Data
  const [alerts, setAlerts] = useState([])
  const [cameras, setCameras] = useState([])

  const fetchData = useCallback(async () => {
    try {
      const [statsRes, trafficRes, lanesRes, operatorsRes, alertsRes, camerasRes] = await Promise.all([
        api.get('/dashboard/stats'),
        api.get('/traffic/analytics'),
        api.get('/toll-lanes'),
        api.get('/users/operators'),
        api.get('/alerts'),
        api.get('/cameras')
      ])
      
      setStats(statsRes.data)
      setLanes(lanesRes.data)
      setOperators(operatorsRes.data)
      setAlerts(alertsRes.data.slice(0, 10))
      setCameras(camerasRes.data)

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
      console.error('Failed to fetch dashboard data', err)
    }
  }, [])

  useEffect(() => {
    fetchData()
    const interval = setInterval(fetchData, 30000)
    return () => clearInterval(interval)
  }, [fetchData])

  const toggleEmergencyMode = async () => {
    const newState = !isEmergencyMode
    setIsEmergencyMode(newState)
    if (newState) {
      toast.error('⚠️ EMERGENCY MODE ACTIVATED: OPENING ALL LANES', {
        duration: 5000,
        position: 'top-center',
        style: { background: '#ef4444', color: '#fff', fontWeight: 'bold' }
      })
      // Open all lanes in parallel
      try {
        await Promise.all(lanes.map(l => api.put(`/toll-lanes/${l.id}/status`, { status: 'open' })))
        fetchData()
      } catch (err) {
        toast.error('Failed to open all lanes')
      }
    } else {
      toast.success('System normalized. Resuming standard protocols.')
    }
  }

  const handleExport = () => {
    if (!stats) return
    const data = `TollPlaza AI - Admin Command Center Report\nGenerated: ${new Date().toLocaleString()}\n\n` +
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

  // Operator Actions
  const handleAddOperator = async (e) => {
    e.preventDefault()
    setOpLoading(true)
    try {
      await api.post('/users/operators', operatorFormData)
      toast.success('Operator Registered successfully!')
      setOperatorFormData({ name: '', username: '', email: '', password: '' })
      fetchData()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to register operator')
    } finally {
      setOpLoading(false)
    }
  }

  const handleRemoveOperator = async (id) => {
    if (!window.confirm('Are you sure you want to remove this operator?')) return
    try {
      await api.delete(`/users/operators/${id}`)
      toast.success('Operator removed successfully')
      fetchData()
    } catch (err) {
      toast.error('Failed to remove operator')
    }
  }

  // Lane Actions
  const handleAddLane = async (e) => {
    e.preventDefault()
    try {
      await api.post('/toll-lanes', laneFormData)
      toast.success('Toll Lane Added!')
      setLaneFormData({ lane_number: '', status: 'open', traffic_flow: 'low' })
      fetchData()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add toll lane')
    }
  }

  const handleUpdateLaneStatus = async (id, currentStatus) => {
    const nextStatus = currentStatus === 'open' ? 'closed' : 'open'
    try {
      await api.put(`/toll-lanes/${id}/status`, { status: nextStatus })
      toast.success(`Lane status modified to ${nextStatus.toUpperCase()}`)
      fetchData()
    } catch (err) {
      toast.error('Failed to modify lane status')
    }
  }

  const handleDeleteLane = async (id) => {
    if (!window.confirm('Delete this toll lane permanently?')) return
    try {
      await api.delete(`/toll-lanes/${id}`)
      toast.success('Toll Lane deleted')
      fetchData()
    } catch (err) {
      toast.error('Failed to delete toll lane')
    }
  }

  if (!stats) return <LoadingScreen />

  const laneData = {
    labels: stats.laneStatus.map(l => `Lane ${l.lane_number}`),
    datasets: [{
      label: 'Vehicles',
      data: stats.laneStatus.map(l => l.vehicle_count),
      backgroundColor: stats.laneStatus.map(l => l.status === 'open' ? '#14b8a6' : '#ef4444')
    }]
  }

  const vehicleTypeData = {
    labels: stats.vehicleTypes.map(v => v.vehicle_type),
    datasets: [{
      data: stats.vehicleTypes.map(v => v.count),
      backgroundColor: ['#3b82f6', '#8b5cf6', '#06b6d4', '#f59e0b', '#ef4444']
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

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className={`min-h-screen p-8 transition-colors duration-500 bg-[#070b13] text-white ${isEmergencyMode ? 'bg-red-950/10' : ''}`}
    >
      <div className={`fixed inset-0 pointer-events-none transition-opacity duration-500 border-[20px] border-red-500/20 z-40 ${isEmergencyMode ? 'opacity-100' : 'opacity-0'}`} />

      {/* Admin Command Header */}
      <header className="flex justify-between items-center mb-10 flex-wrap gap-4 relative z-10 border-b border-teal-500/10 pb-6">
        <div>
          <motion.h1
            className={`text-4xl font-black tracking-tighter uppercase italic ${isEmergencyMode ? 'text-red-500' : 'bg-gradient-to-r from-teal-400 to-indigo-500 bg-clip-text text-transparent'}`}
            animate={{ backgroundPosition: isEmergencyMode ? '0% 0%' : ['0% 50%', '100% 50%', '0% 50%'] }}
            transition={{ duration: 5, repeat: Infinity }}
            style={{ backgroundSize: '200% 200%' }}
          >
            {isEmergencyMode ? '🚨 EMERGENCY OVERRIDE' : '🛡️ ADMIN COMMAND CENTER'}
          </motion.h1>
          <p className="text-slate-500 text-xs font-black tracking-[0.3em] uppercase mt-1">Plaza Mainframe Control Node</p>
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
            {isEmergencyMode ? '⚠️ DISABLE OVERRIDE' : '🚨 EMERGENCY ALL OPEN'}
          </motion.button>
          
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={handleExport}
            className="px-6 py-3 glass hover:bg-slate-800/50 rounded-xl flex items-center gap-2 text-slate-300 font-bold"
          >
            📥 System Report
          </motion.button>
        </div>
      </header>

      {/* Modern High-Tech Navigation Tabs */}
      <div className="flex gap-4 mb-8 border-b border-white/5 pb-4">
        {[
          { id: 'overview', label: '📊 OVERVIEW', icon: '📈' },
          { id: 'lanes', label: '🛣️ TOLL LANES', icon: '🚦' },
          { id: 'operators', label: '👥 OPERATORS', icon: '👤' },
          { id: 'alerts', label: '🚨 ALERTS & CAMERAS', icon: '📹' }
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-6 py-3.5 rounded-xl font-bold text-[11px] uppercase tracking-widest transition-all border flex items-center gap-2 ${
              activeTab === tab.id
                ? 'bg-gradient-to-r from-teal-500 to-indigo-600 text-white border-teal-400 shadow-lg shadow-teal-500/20'
                : 'bg-white/5 border-white/5 text-slate-400 hover:bg-white/10 hover:text-white'
            }`}
          >
            <span>{tab.icon}</span> {tab.label}
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        {activeTab === 'overview' && (
          <motion.div
            key="overview"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="space-y-8"
          >
            {/* Stats Grid */}
            <div className="grid grid-cols-4 gap-6 responsive-grid-4">
              {[
                { label: 'Total Revenue', value: `₹${revenue}`, icon: '💰', color: 'from-teal-500 to-cyan-500' },
                { label: 'Total Vehicles', value: stats.vehicleCount, icon: '🚗', color: 'from-blue-500 to-indigo-500' },
                { label: 'Operational Lanes', value: stats.activeLanes, icon: '🛣️', color: 'from-purple-500 to-pink-500' },
                { label: "Today's Trans", value: stats.dailyTransactions, icon: '📊', color: 'from-amber-500 to-orange-500' }
              ].map((stat, i) => (
                <motion.div
                  key={i}
                  whileHover={{ scale: 1.03, y: -4 }}
                  className="glass-premium p-6 rounded-2xl relative overflow-hidden border-teal-500/10"
                >
                  <div className={`absolute inset-0 bg-gradient-to-br ${stat.color} opacity-[0.03]`} />
                  <div className="relative z-10">
                    <div className="text-3xl mb-2">{stat.icon}</div>
                    <div className="text-3xl font-black text-white italic">{stat.value}</div>
                    <div className="text-slate-500 mt-1 uppercase text-[9px] font-black tracking-widest">{stat.label}</div>
                  </div>
                </motion.div>
              ))}
            </div>

            {/* Widgets Section */}
            <div className="grid grid-cols-3 gap-6 responsive-grid-3">
              <WeatherWidget />
              <SystemHealth />
              <div className="glass-premium p-6 rounded-2xl relative overflow-hidden border-teal-500/10">
                <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/5 to-teal-500/5" />
                <h3 className="text-[10px] font-black mb-4 uppercase tracking-[0.2em] text-teal-400 italic">Quick Commands</h3>
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { label: '📸 Plate Scan', action: () => window.location.href = '/anpr' },
                    { label: '📹 Monitor', action: () => window.location.href = '/cctv' },
                    { label: '🧠 AI Logic', action: () => window.location.href = '/traffic' },
                    { label: '🚨 Alerts', action: () => window.location.href = '/alerts' },
                  ].map((item, i) => (
                    <button
                      key={i}
                      onClick={item.action}
                      className="px-3 py-3 bg-white/5 border border-white/5 hover:border-teal-500/30 hover:bg-teal-500/5 rounded-xl text-[10px] font-black tracking-widest uppercase transition-all"
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Charts Section */}
            <div className="grid grid-cols-2 gap-6 responsive-grid-2">
              <div className="glass p-6 rounded-2xl border-white/5">
                <h3 className="text-sm font-black mb-4 uppercase tracking-widest text-slate-400">📈 Traffic Analysis</h3>
                {hourlyData && <Line data={hourlyData} options={lineOptions} />}
              </div>

              <div className="glass p-6 rounded-2xl border-white/5">
                <h3 className="text-sm font-black mb-4 uppercase tracking-widest text-slate-400">🚦 Lane Performance</h3>
                <Bar data={laneData} options={barOptions} />
              </div>
            </div>

            {/* Live Activity Stream */}
            <div className="glass-premium p-8 rounded-[40px] border border-white/5 relative overflow-hidden">
              <div className="absolute inset-0 bg-gradient-to-br from-teal-500/5 to-indigo-500/5" />
              <div className="flex justify-between items-center mb-8">
                <div>
                  <h3 className="text-lg font-black text-white uppercase italic">Live Activity Stream</h3>
                  <p className="text-xs text-slate-500 font-bold uppercase tracking-widest">Neural Sync Active | Latency: 12ms</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 bg-teal-400 rounded-full animate-ping" />
                  <span className="text-[10px] font-black text-teal-400 uppercase tracking-widest">Connected</span>
                </div>
              </div>

              <div className="space-y-3 max-h-96 overflow-y-auto pr-2">
                {activeTransactions.length === 0 ? (
                  <p className="text-center py-10 text-slate-600 font-bold uppercase text-sm tracking-[0.3em]">No incoming traffic streams...</p>
                ) : (
                  activeTransactions.map(tx => (
                    <div
                      key={tx.id}
                      className="bg-black/40 border border-white/5 p-4 rounded-xl flex justify-between items-center hover:bg-white/5 hover:border-teal-500/30 transition-all group"
                    >
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 glass rounded-lg flex items-center justify-center text-xl">
                          {tx.vehicle_type === 'bike' ? '🏍️' : tx.vehicle_type === 'car' ? '🚗' : tx.vehicle_type === 'bus' ? '🚌' : '🚚'}
                        </div>
                        <div>
                          <p className="text-sm font-black font-mono text-white tracking-widest">{tx.vehicle_number}</p>
                          <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">Lane {tx.lane_number} | {tx.payment_method?.toUpperCase()}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-md font-black text-teal-400 italic">₹{tx.amount}</p>
                        <p className="text-[9px] text-slate-600 font-bold uppercase">{new Date(tx.transaction_time).toLocaleTimeString()}</p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </motion.div>
        )}

        {activeTab === 'lanes' && (
          <motion.div
            key="lanes"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="grid lg:grid-cols-12 gap-8"
          >
            {/* Lane Management List */}
            <div className="lg:col-span-8 space-y-4">
              <h3 className="text-xl font-black italic text-white uppercase tracking-tighter mb-4">ACTIVE LANES CONFIGURATION</h3>
              
              <div className="grid md:grid-cols-2 gap-4">
                {lanes.map(lane => (
                  <div key={lane.id} className="glass-premium p-6 rounded-2xl border border-white/5 flex flex-col justify-between h-48 relative overflow-hidden group hover:border-teal-500/30 transition-all">
                    <div className="absolute top-0 right-0 w-24 h-24 bg-teal-500/5 rounded-bl-full" />
                    
                    <div>
                      <div className="flex justify-between items-start">
                        <div>
                          <span className="text-[10px] text-slate-500 font-black uppercase tracking-widest">Toll Node</span>
                          <h4 className="text-2xl font-black text-white italic tracking-tighter">LANE 0{lane.lane_number}</h4>
                        </div>
                        <span className={`px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest ${
                          lane.status === 'open' ? 'text-teal-400 bg-teal-500/10 border border-teal-500/20' : 'text-red-400 bg-red-500/10 border border-red-500/20'
                        }`}>
                          {lane.status}
                        </span>
                      </div>

                      <div className="mt-4 flex gap-6 text-[10px] font-black text-slate-400 uppercase tracking-widest">
                        <div>
                          <p className="text-slate-600 font-bold">Vehicles</p>
                          <p className="text-white mt-0.5">{lane.vehicle_count}</p>
                        </div>
                        <div>
                          <p className="text-slate-600 font-bold">Traffic flow</p>
                          <p className="text-teal-400 mt-0.5">{lane.traffic_flow || 'LOW'}</p>
                        </div>
                      </div>
                    </div>

                    <div className="flex gap-2 mt-4 border-t border-white/5 pt-4">
                      <button
                        onClick={() => handleUpdateLaneStatus(lane.id, lane.status)}
                        className={`flex-1 py-2 rounded-lg text-[9px] font-black uppercase tracking-widest transition-all ${
                          lane.status === 'open' ? 'bg-red-500/10 hover:bg-red-500/20 text-red-400' : 'bg-teal-500/10 hover:bg-teal-500/20 text-teal-400'
                        }`}
                      >
                        {lane.status === 'open' ? '🔒 Close Lane' : '🔓 Open Lane'}
                      </button>
                      <button
                        onClick={() => handleDeleteLane(lane.id)}
                        className="py-2 px-3 bg-white/5 hover:bg-red-600 hover:text-white rounded-lg text-[9px] font-black uppercase transition-all"
                      >
                        🗑️ Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Add Lane Panel */}
            <div className="lg:col-span-4">
              <div className="glass-premium p-8 rounded-3xl border border-teal-500/10 relative overflow-hidden">
                <div className="absolute -top-12 -right-12 w-24 h-24 bg-teal-500/10 rounded-full blur-2xl" />
                
                <h3 className="text-lg font-black text-teal-400 uppercase italic tracking-tighter mb-6">➕ ADD TOLL LANE</h3>
                
                <form onSubmit={handleAddLane} className="space-y-4">
                  <div>
                    <label className="block text-[9px] font-black text-slate-500 uppercase tracking-widest mb-1.5">Lane Number (Unique)</label>
                    <input
                      type="number"
                      required
                      value={laneFormData.lane_number}
                      onChange={e => setLaneFormData(prev => ({ ...prev, lane_number: e.target.value }))}
                      placeholder="e.g. 5"
                      className="w-full p-4 bg-slate-900/50 border border-slate-800 focus:border-teal-500 rounded-xl outline-none text-white text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-[9px] font-black text-slate-500 uppercase tracking-widest mb-1.5">Initial Status</label>
                    <select
                      value={laneFormData.status}
                      onChange={e => setLaneFormData(prev => ({ ...prev, status: e.target.value }))}
                      className="w-full p-4 bg-slate-900/50 border border-slate-800 focus:border-teal-500 rounded-xl outline-none text-white text-sm"
                    >
                      <option value="open">Open</option>
                      <option value="closed">Closed</option>
                    </select>
                  </div>

                  <button
                    type="submit"
                    className="w-full py-4 bg-gradient-to-r from-teal-500 to-indigo-600 hover:from-teal-400 hover:to-indigo-500 text-white rounded-xl text-[10px] font-black uppercase tracking-widest transition-all shadow-lg shadow-teal-500/20"
                  >
                    DEPLOY LANE NODE
                  </button>
                </form>
              </div>
            </div>
          </motion.div>
        )}

        {activeTab === 'operators' && (
          <motion.div
            key="operators"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="grid lg:grid-cols-12 gap-8"
          >
            {/* Operator List */}
            <div className="lg:col-span-8 space-y-4">
              <h3 className="text-xl font-black italic text-white uppercase tracking-tighter mb-4">OPERATOR CADRE</h3>
              
              <div className="glass rounded-3xl border border-white/5 overflow-hidden">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-white/5 bg-white/5 text-[9px] font-black uppercase text-slate-500 tracking-widest">
                      <th className="p-5">Name & User ID</th>
                      <th className="p-5">Email Address</th>
                      <th className="p-5">Created At</th>
                      <th className="p-5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {operators.map(op => (
                      <tr key={op.id} className="hover:bg-white/5 transition-colors group">
                        <td className="p-5">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-full bg-indigo-500/10 border border-indigo-500/30 flex items-center justify-center text-sm font-black text-indigo-400 uppercase">
                              {op.name ? op.name.substring(0, 2) : 'OP'}
                            </div>
                            <div>
                              <p className="font-bold text-white uppercase text-xs">{op.name}</p>
                              <p className="text-[10px] text-slate-500 font-mono">@{op.username}</p>
                            </div>
                          </div>
                        </td>
                        <td className="p-5 text-slate-300 font-mono text-xs">{op.email}</td>
                        <td className="p-5 text-slate-500 font-mono text-xs">{new Date(op.created_at).toLocaleDateString()}</td>
                        <td className="p-5 text-right">
                          <button
                            onClick={() => handleRemoveOperator(op.id)}
                            className="px-4 py-2 bg-red-500/10 hover:bg-red-500 text-red-400 hover:text-white rounded-lg text-[9px] font-black uppercase transition-all"
                          >
                            Remove Unit
                          </button>
                        </td>
                      </tr>
                    ))}
                    {operators.length === 0 && (
                      <tr>
                        <td colSpan="4" className="text-center p-10 text-slate-600 font-bold uppercase text-xs tracking-widest">No active operators assigned.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Register Operator Form */}
            <div className="lg:col-span-4">
              <div className="glass-premium p-8 rounded-3xl border border-teal-500/10 relative overflow-hidden">
                <div className="absolute -top-12 -right-12 w-24 h-24 bg-indigo-500/10 rounded-full blur-2xl" />
                
                <h3 className="text-lg font-black text-indigo-400 uppercase italic tracking-tighter mb-6">👤 REGISTER NEW OPERATOR</h3>
                
                <form onSubmit={handleAddOperator} className="space-y-4">
                  <div>
                    <label className="block text-[9px] font-black text-slate-500 uppercase tracking-widest mb-1.5">Full Name</label>
                    <input
                      type="text"
                      required
                      value={operatorFormData.name}
                      onChange={e => setOperatorFormData(prev => ({ ...prev, name: e.target.value }))}
                      placeholder="Jane Doe"
                      className="w-full p-4 bg-slate-900/50 border border-slate-800 focus:border-indigo-500 rounded-xl outline-none text-white text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-[9px] font-black text-slate-500 uppercase tracking-widest mb-1.5">Username</label>
                    <input
                      type="text"
                      required
                      value={operatorFormData.username}
                      onChange={e => setOperatorFormData(prev => ({ ...prev, username: e.target.value }))}
                      placeholder="janedoe"
                      className="w-full p-4 bg-slate-900/50 border border-slate-800 focus:border-indigo-500 rounded-xl outline-none text-white text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-[9px] font-black text-slate-500 uppercase tracking-widest mb-1.5">Email Address</label>
                    <input
                      type="email"
                      required
                      value={operatorFormData.email}
                      onChange={e => setOperatorFormData(prev => ({ ...prev, email: e.target.value }))}
                      placeholder="jane@tollplaza.ai"
                      className="w-full p-4 bg-slate-900/50 border border-slate-800 focus:border-indigo-500 rounded-xl outline-none text-white text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-[9px] font-black text-slate-500 uppercase tracking-widest mb-1.5">Access Password</label>
                    <input
                      type="password"
                      required
                      value={operatorFormData.password}
                      onChange={e => setOperatorFormData(prev => ({ ...prev, password: e.target.value }))}
                      placeholder="••••••••"
                      className="w-full p-4 bg-slate-900/50 border border-slate-800 focus:border-indigo-500 rounded-xl outline-none text-white text-sm"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={opLoading}
                    className="w-full py-4 bg-gradient-to-r from-indigo-500 to-teal-500 hover:from-indigo-400 hover:to-teal-400 text-white rounded-xl text-[10px] font-black uppercase tracking-widest transition-all shadow-lg shadow-indigo-500/20 disabled:opacity-55"
                  >
                    {opLoading ? 'COMMISSIONING...' : 'COMMISSION OPERATOR'}
                  </button>
                </form>
              </div>
            </div>
          </motion.div>
        )}

        {activeTab === 'alerts' && (
          <motion.div
            key="alerts"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="grid lg:grid-cols-12 gap-8"
          >
            {/* Cameras Data */}
            <div className="lg:col-span-6 space-y-4">
              <h3 className="text-xl font-black italic text-white uppercase tracking-tighter mb-4">📹 CAMERAS STREAM NODES</h3>
              <div className="grid md:grid-cols-2 gap-4">
                {cameras.map(cam => (
                  <div key={cam.id} className="glass p-5 rounded-2xl border border-white/5 space-y-3 relative overflow-hidden group hover:border-teal-500/30 transition-all">
                    <div className="flex justify-between items-center">
                      <span className="text-[10px] font-mono text-teal-400 tracking-wider">NODE_{cam.camera_id}</span>
                      <span className={`w-2 h-2 rounded-full ${
                        cam.status === 'active' ? 'bg-green-500 shadow-[0_0_10px_#22c55e]' : 'bg-red-500'
                      }`} />
                    </div>
                    <div>
                      <h4 className="font-bold text-white uppercase text-xs">{cam.location}</h4>
                      <p className="text-[9px] text-slate-500 font-black uppercase mt-1">TYPE: {cam.camera_type}</p>
                    </div>
                    <div className="bg-black/30 border border-white/5 p-3 rounded-lg text-[9px] font-mono text-slate-500 flex justify-between uppercase">
                      <span>Stream: Online</span>
                      <span>1080P @ 30FPS</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Alerts Data */}
            <div className="lg:col-span-6 space-y-4">
              <h3 className="text-xl font-black italic text-white uppercase tracking-tighter mb-4">🚨 RECENT INCIDENT ALERTS</h3>
              <div className="glass rounded-3xl border border-white/5 divide-y divide-white/5">
                {alerts.map(alert => (
                  <div key={alert.id} className="p-5 flex justify-between items-center group hover:bg-white/[0.02] transition-all">
                    <div className="flex gap-4">
                      <div className="text-2xl mt-0.5">
                        {alert.severity === 'critical' || alert.severity === 'high' ? '🚨' : '⚠️'}
                      </div>
                      <div>
                        <p className="font-bold text-white uppercase text-xs">{alert.alert_type}</p>
                        <p className="text-[10px] text-slate-400 mt-1">{alert.description}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className={`px-2.5 py-0.5 rounded text-[8px] font-black uppercase tracking-wider ${
                        alert.severity === 'critical' ? 'text-red-400 bg-red-500/10' :
                        alert.severity === 'high' ? 'text-orange-400 bg-orange-500/10' :
                        'text-yellow-400 bg-yellow-500/10'
                      }`}>
                        {alert.severity}
                      </span>
                      <p className="text-[9px] text-slate-600 mt-2 font-mono">{new Date(alert.created_at).toLocaleTimeString()}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <LiveTicker />
    </motion.div>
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
        COMMISSIONING MAINFRAME SYSTEMS...
      </motion.p>
    </div>
  )
}
