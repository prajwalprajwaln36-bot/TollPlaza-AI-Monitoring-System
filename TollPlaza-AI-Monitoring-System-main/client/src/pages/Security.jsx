import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import api from '../api/axios'
import { toast } from 'react-hot-toast'

export default function Security() {
  const [blocklist, setBlocklist] = useState([])
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const [form, setForm] = useState({
    vehicle_number: '',
    reason: '',
    severity: 'medium',
    notes: ''
  })

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    try {
      const [listRes, statsRes] = await Promise.all([
        api.get('/security/list'),
        api.get('/security/stats')
      ])
      setBlocklist(listRes.data)
      setStats(statsRes.data)
      setLoading(false)
    } catch (err) {
      toast.error('Failed to sync security protocols')
    }
  }

  const handleBlock = async (e) => {
    e.preventDefault()
    try {
      await api.post('/security/block', form)
      toast.success('VEHICLE BLACKLISTED', {
        style: { background: '#ef4444', color: '#fff', fontWeight: 'bold' }
      })
      setForm({ vehicle_number: '', reason: '', severity: 'medium', notes: '' })
      fetchData()
    } catch (err) {
      toast.error('Blocking procedure failed')
    }
  }

  const handleRestore = async (id) => {
    try {
      await api.put(`/security/restore/${id}`)
      toast.success('Access Restored')
      fetchData()
    } catch (err) {
      toast.error('Restoration failed')
    }
  }

  return (
    <motion.div 
      initial={{ opacity: 0 }} 
      animate={{ opacity: 1 }} 
      className="p-8 space-y-8"
    >
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-4xl font-black text-white italic tracking-tighter flex items-center gap-4">
            <span className="text-red-500 animate-pulse">🛡️</span> SECURITY & BLOCKLIST
          </h1>
          <p className="text-slate-500 font-bold uppercase tracking-widest text-xs mt-2">Threat Mitigation Control Panel</p>
        </div>
        <div className="flex gap-4">
           <div className="glass px-6 py-3 rounded-2xl border-l-4 border-red-500">
              <p className="text-[10px] text-slate-500 font-bold uppercase">System Status</p>
              <p className="text-red-400 font-black text-sm animate-pulse">LOCKDOWN ENABLED</p>
           </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-4 gap-6">
        {[
          { label: 'Total Blocked', value: stats?.totalBlocked || 0, color: 'text-white' },
          { label: 'Active Threats', value: stats?.activeThreats || 0, color: 'text-red-500' },
          { label: 'Restored Access', value: stats?.restoredCount || 0, color: 'text-green-500' },
          { label: 'Critical Level', value: stats?.criticalThreats || 0, color: 'text-pink-500' },
        ].map((s, i) => (
          <motion.div
            key={s.label}
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: i * 0.1 }}
            className="glass p-6 rounded-2xl border border-white/5 relative overflow-hidden group"
          >
            <div className="absolute -right-4 -top-4 text-6xl opacity-5 grayscale group-hover:grayscale-0 transition-all">🛡️</div>
            <p className="text-xs font-black text-slate-500 uppercase tracking-widest mb-2">{s.label}</p>
            <p className={`text-4xl font-black ${s.color}`}>{s.value}</p>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-12 gap-8">
        {/* Block Form */}
        <div className="col-span-4 space-y-6">
          <motion.div 
            initial={{ x: -20, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            className="glass p-8 rounded-3xl border border-red-500/20 relative"
          >
            <div className="absolute inset-0 bg-red-500/5 pointer-events-none rounded-3xl" />
            <h3 className="text-xl font-black text-white mb-6 flex items-center gap-2">
              <span className="w-2 h-2 bg-red-500 rounded-full animate-ping" />
              ADD TO BLACKLIST
            </h3>
            
            <form onSubmit={handleBlock} className="space-y-4">
              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase ml-1">Vehicle Plate</label>
                <input
                  type="text"
                  placeholder="e.g. KA01HH1234"
                  value={form.vehicle_number}
                  onChange={e => setForm({...form, vehicle_number: e.target.value.toUpperCase()})}
                  className="w-full bg-slate-900/50 border border-slate-700 p-4 rounded-xl text-white font-mono focus:border-red-500 outline-none transition"
                  required
                />
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase ml-1">Reason for Blocking</label>
                <select
                  value={form.reason}
                  onChange={e => setForm({...form, reason: e.target.value})}
                  className="w-full bg-slate-900/50 border border-slate-700 p-4 rounded-xl text-white outline-none focus:border-red-500"
                  required
                >
                  <option value="">Select Reason...</option>
                  <option value="Criminal Investigation">Criminal Investigation</option>
                  <option value="Illegal Activity">Illegal Activity</option>
                  <option value="Outstanding Fines">Outstanding Fines</option>
                  <option value="Stolen Vehicle">Stolen Vehicle</option>
                  <option value="Suspicious Movement">Suspicious Movement</option>
                  <option value="Restricted Entry">Restricted Entry</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase ml-1">Severity</label>
                  <select
                    value={form.severity}
                    onChange={e => setForm({...form, severity: e.target.value})}
                    className="w-full bg-slate-900/50 border border-slate-700 p-4 rounded-xl text-white"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="critical">Critical</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase ml-1">Notes (Private)</label>
                <textarea
                  placeholder="Additional intelligence..."
                  value={form.notes}
                  onChange={e => setForm({...form, notes: e.target.value})}
                  className="w-full bg-slate-900/50 border border-slate-700 p-4 rounded-xl text-white h-24 outline-none focus:border-red-500"
                />
              </div>

              <div className="flex gap-4 pt-4">
                <button
                  type="submit"
                  className="flex-1 bg-red-600 hover:bg-red-500 text-white font-black py-4 rounded-xl shadow-lg shadow-red-500/20 transition-all uppercase tracking-tighter"
                >
                  BLOCK VEHICLE
                </button>
                <button
                  type="button"
                  onClick={() => setForm({ vehicle_number: '', reason: '', severity: 'medium', notes: '' })}
                  className="px-6 bg-slate-800 text-slate-400 font-bold rounded-xl hover:bg-slate-700 transition"
                >
                  CLEAR
                </button>
              </div>
            </form>
          </motion.div>
        </div>

        {/* Live Blocklist Table */}
        <div className="col-span-8">
          <motion.div 
            initial={{ x: 20, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            className="glass rounded-3xl border border-white/5 overflow-hidden"
          >
            <div className="p-6 border-b border-white/5 bg-white/5 flex justify-between items-center">
               <h3 className="text-xl font-black text-white italic tracking-tighter">LIVE BLOCKLIST REGISTRY</h3>
               <span className="text-xs font-bold text-slate-500 uppercase tracking-widest">{blocklist.length} Records Active</span>
            </div>
            
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-slate-900/50 border-b border-white/5">
                  <tr>
                    {['Vehicle', 'Reason', 'Severity', 'Blocked At', 'Status', 'Action'].map(h => (
                      <th key={h} className="px-6 py-4 text-left text-[10px] font-black text-slate-500 uppercase tracking-widest">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  <AnimatePresence>
                    {blocklist.map((item, i) => (
                      <motion.tr
                        key={item.id}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className={`group hover:bg-white/5 transition ${item.status === 'blocked' ? 'bg-red-500/[0.02]' : 'opacity-60 grayscale'}`}
                      >
                        <td className="px-6 py-4 font-mono font-black text-white">{item.vehicle_number}</td>
                        <td className="px-6 py-4 text-sm text-slate-300 font-bold">{item.reason}</td>
                        <td className="px-6 py-4">
                           <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-tighter ${
                             item.severity === 'critical' ? 'bg-red-500 text-white animate-pulse' :
                             item.severity === 'high' ? 'bg-pink-500/20 text-pink-400' :
                             item.severity === 'medium' ? 'bg-orange-500/20 text-orange-400' :
                             'bg-blue-500/20 text-blue-400'
                           }`}>
                             {item.severity}
                           </span>
                        </td>
                        <td className="px-6 py-4 text-[10px] text-slate-500 font-bold">
                          {new Date(item.blocked_at).toLocaleString()}
                        </td>
                        <td className="px-6 py-4">
                           <span className={`text-[10px] font-black uppercase ${item.status === 'blocked' ? 'text-red-500' : 'text-green-500'}`}>
                             {item.status === 'blocked' ? '🔴 BLOCKED' : '🟢 RESTORED'}
                           </span>
                        </td>
                        <td className="px-6 py-4">
                          {item.status === 'blocked' ? (
                            <button
                              onClick={() => handleRestore(item.id)}
                              className="px-4 py-2 bg-green-500/20 text-green-400 rounded-lg text-[10px] font-black hover:bg-green-500/30 transition uppercase"
                            >
                              RESTORE ACCESS
                            </button>
                          ) : (
                            <span className="text-[10px] text-slate-600 italic">BY {item.restored_by || 'SYSTEM'}</span>
                          )}
                        </td>
                      </motion.tr>
                    ))}
                  </AnimatePresence>
                </tbody>
              </table>
            </div>
          </motion.div>
        </div>
      </div>
    </motion.div>
  )
}
