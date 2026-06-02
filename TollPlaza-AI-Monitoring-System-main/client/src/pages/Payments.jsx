import { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import api from '../api/axios'
import { Chart, registerables } from 'chart.js'
import { Bar, Doughnut, Line } from 'react-chartjs-2'
import { toast } from 'react-hot-toast'

import { useLiveSystem } from '../contexts/LiveSystemContext'

Chart.register(...registerables)

export default function Payments() {
  const { formatCurrency } = useLiveSystem()
  const [transactions, setTransactions] = useState([])
  const [report, setReport] = useState(null)
  const [showModal, setShowModal] = useState(false)
  const [selectedIds, setSelectedIds] = useState([])
  const [selectionMode, setSelectionMode] = useState(false)
  const [form, setForm] = useState({ vehicle_id: '', toll_lane_id: '1', payment_method: 'cash' })
  const longPressTimer = useRef(null);

  useEffect(() => { fetchData() }, [])

  const fetchData = async () => {
    try {
      const [txRes, reportRes] = await Promise.all([
        api.get('/transactions'),
        api.get('/transactions/revenue')
      ])
      setTransactions(txRes.data)
      setReport(reportRes.data)
    } catch (err) {
      toast.error('Failed to fetch data')
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      await api.post('/transactions', form)
      toast.success('Payment recorded!')
      setShowModal(false)
      fetchData()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error')
    }
  }

  const handleClearAll = async () => {
    if (!confirm('CRITICAL: This will permanently delete ALL transaction and revenue records. Continue?')) return
    try {
      await api.delete('/transactions/clear')
      toast.success('All records cleared')
      fetchData()
    } catch (err) {
      toast.error('Failed to clear records')
    }
  }

  const handleBulkDelete = async () => {
    if (!confirm(`Delete ${selectedIds.length} selected records?`)) return
    try {
      await api.post('/transactions/bulk-delete', { ids: selectedIds })
      toast.success('Selected records deleted')
      setSelectedIds([])
      setSelectionMode(false)
      fetchData()
    } catch (err) {
      toast.error('Bulk delete failed')
    }
  }

  const handleSelectAll = () => {
    if (selectedIds.length === transactions.length) {
      setSelectedIds([])
    } else {
      setSelectedIds(transactions.map(t => t.id))
    }
  }

  const startLongPress = (id) => {
    longPressTimer.current = setTimeout(() => {
      setSelectionMode(true)
      setSelectedIds([id])
      toast('Bulk Selection Active', { icon: '📝' })
    }, 700)
  }

  const stopLongPress = () => {
    if (longPressTimer.current) clearTimeout(longPressTimer.current)
  }

  const toggleSelect = (id) => {
    if (!selectionMode) return
    setSelectedIds(prev => 
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    )
  }

  const handleExport = () => {
    const csv = transactions.map(t =>
      `${t.vehicle_number},${t.vehicle_type},Lane ${t.lane_number},${formatCurrency(t.amount)},${t.payment_status},${t.payment_method}`
    ).join('\n')
    const blob = new Blob([`Vehicle,Type,Lane,Amount,Status,Method\n${csv}`], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `payments-${Date.now()}.csv`
    a.click()
    URL.revokeObjectURL(url)
    toast.success('Report exported!')
  }

  const dailyData = report ? {
    labels: report.daily.map(d => d.date),
    datasets: [{
      label: 'Daily Revenue',
      data: report.daily.map(d => d.total),
      backgroundColor: '#3b82f6',
      borderColor: '#3b82f6',
      fill: true,
      tension: 0.4
    }]
  } : null

  const byTypeData = report ? {
    labels: report.byType.map(t => t.vehicle_type),
    datasets: [{
      data: report.byType.map(t => t.total),
      backgroundColor: ['#3b82f6', '#8b5cf6', '#10b981', '#f59e0b', '#ef4444']
    }]
  } : null

  const paymentMethodData = report ? {
    labels: report.byMethod.map(m => m.payment_method.toUpperCase()),
    datasets: [{
      data: report.byMethod.map(m => m.total),
      backgroundColor: ['#f59e0b', '#3b82f6', '#8b5cf6', '#10b981', '#6366f1', '#ec4899', '#06b6d4'],
      borderWidth: 0,
      hoverOffset: 10
    }]
  } : {
    labels: ['No Data'],
    datasets: [{ data: [1], backgroundColor: ['#334155'] }]
  }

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
          💳 Payment System
        </motion.h1>
        <div className="flex gap-3">
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={handleExport}
            className="px-4 py-2 glass rounded-xl hover:bg-slate-800/50"
          >
            📥 Export
          </motion.button>
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => setShowModal(true)}
            className="px-6 py-3 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 rounded-xl font-semibold"
          >
            + New Transaction
          </motion.button>
        </div>
      </div>

      {/* Revenue Summary Cards */}
      {report && (
        <div className="grid grid-cols-3 gap-6 mb-8 responsive-grid-3">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="glass p-6 rounded-2xl relative overflow-hidden"
          >
            <div className="absolute inset-0 bg-gradient-to-br from-green-500 to-emerald-500 opacity-5" />
            <div className="relative z-10">
              <p className="text-slate-400 mb-2">💰 Total Revenue</p>
              <p className="text-4xl font-bold text-green-400">{formatCurrency(report.totalRevenue)}</p>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="glass p-6 rounded-2xl"
          >
            <p className="text-slate-400 mb-2">📊 Today's Transactions</p>
            <p className="text-4xl font-bold text-blue-400">{transactions.filter(t => new Date(t.transaction_time).toDateString() === new Date().toDateString()).length}</p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="glass p-6 rounded-2xl"
          >
            <p className="text-slate-400 mb-2">🚑 Emergency Passes</p>
            <p className="text-4xl font-bold text-red-400">{transactions.filter(t => t.is_emergency_pass).length}</p>
          </motion.div>
        </div>
      )}

      {/* Charts */}
      <div className="grid grid-cols-2 gap-6 responsive-grid-2 mb-8">
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          className="glass p-6 rounded-2xl"
        >
          <h3 className="text-xl font-semibold mb-4">📈 Daily Revenue</h3>
          {dailyData && <Line data={dailyData} options={{
            responsive: true,
            plugins: { legend: { labels: { color: '#f8fafc' } } },
            scales: {
              x: { ticks: { color: '#94a3b8' }, grid: { color: 'rgba(148, 163, 184, 0.1)' } },
              y: { ticks: { color: '#94a3b8' }, grid: { color: 'rgba(148, 163, 184, 0.1)' } }
            }
          }} />}
        </motion.div>

        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          className="glass p-6 rounded-2xl"
        >
          <h3 className="text-xl font-semibold mb-4">💳 Payment Methods</h3>
          <div className="w-64 mx-auto">
            <Doughnut data={paymentMethodData} options={{
              responsive: true,
              plugins: { legend: { labels: { color: '#f8fafc' } } }
            }} />
          </div>
        </motion.div>
      </div>

      {/* Transactions Table */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass rounded-2xl overflow-hidden"
      >
        <div className="p-6 border-b border-slate-700 flex justify-between items-center bg-slate-900/50">
          <div className="flex items-center gap-4">
            <h3 className="text-xl font-semibold">📋 Transaction History</h3>
            <AnimatePresence>
              {selectionMode && (
                <motion.div 
                   initial={{ opacity: 0, x: -10 }}
                   animate={{ opacity: 1, x: 0 }}
                   className="flex gap-2"
                >
                  <button 
                    onClick={handleSelectAll}
                    className="px-3 py-1 bg-blue-500/20 text-blue-400 text-xs font-bold rounded border border-blue-500/30 hover:bg-blue-500/30 transition"
                  >
                    {selectedIds.length === transactions.length ? 'Deselect All' : 'Select All'}
                  </button>
                  <button 
                    onClick={handleBulkDelete}
                    className="px-3 py-1 bg-red-500/20 text-red-400 text-xs font-bold rounded border border-red-500/30 hover:bg-red-500/30 transition"
                  >
                    Delete Selected ({selectedIds.length})
                  </button>
                  <button 
                    onClick={handleClearAll}
                    className="px-3 py-1 bg-orange-500/20 text-orange-400 text-xs font-bold rounded border border-orange-500/30 hover:bg-orange-500/30 transition"
                  >
                    Clear All
                  </button>
                  <button 
                    onClick={() => { setSelectionMode(false); setSelectedIds([]) }}
                    className="px-3 py-1 bg-slate-700 text-slate-300 text-xs font-bold rounded hover:bg-slate-600"
                  >
                    Cancel
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
          <span className="text-sm text-slate-400">{transactions.length} transactions</span>
        </div>
        <div className="overflow-x-auto max-h-[600px] overflow-y-auto custom-scrollbar">
          <table className="w-full min-w-800">

            <thead className="bg-slate-800/50">
              <tr>
                {selectionMode && <th className="px-6 py-4 text-left text-sm font-semibold w-10">Select</th>}
                {['Vehicle', 'Type', 'Lane', 'Amount', 'Method', 'Status', 'Time'].map(h => (
                  <th key={h} className="px-6 py-4 text-left text-sm font-semibold">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {transactions.map((tx, i) => (
                <motion.tr
                  key={tx.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.02 }}
                  onMouseDown={() => startLongPress(tx.id)}
                  onMouseUp={stopLongPress}
                  onMouseLeave={stopLongPress}
                  onTouchStart={() => startLongPress(tx.id)}
                  onTouchEnd={stopLongPress}
                  onClick={() => toggleSelect(tx.id)}
                  className={`border-t border-slate-700 hover:bg-slate-800/30 transition cursor-pointer select-none ${selectedIds.includes(tx.id) ? 'bg-blue-500/10' : ''}`}
                >
                  {selectionMode && (
                    <td className="px-6 py-4">
                      <input 
                        type="checkbox" 
                        checked={selectedIds.includes(tx.id)}
                        onChange={() => {}} // Handled by tr onClick
                        className="w-4 h-4 rounded accent-blue-500"
                      />
                    </td>
                  )}
                  <td className="px-6 py-4 font-mono font-bold text-blue-400">{tx.vehicle_number}</td>
                  <td className="px-6 py-4 capitalize">{tx.vehicle_type}</td>
                  <td className="px-6 py-4">Lane {tx.lane_number}</td>
                  <td className="px-6 py-4 font-bold">{formatCurrency(tx.amount)}</td>
                  <td className="px-6 py-4">
                    <span className={`px-2 py-1 rounded text-xs ${
                      tx.payment_method === 'qr_code' ? 'bg-purple-500/20 text-purple-400' :
                      tx.payment_method === 'rfid' ? 'bg-blue-500/20 text-blue-400' :
                      tx.payment_method === 'fast_tag' ? 'bg-green-500/20 text-green-400' :
                      'bg-yellow-500/20 text-yellow-400'
                    }`}>
                      {tx.payment_method === 'qr_code' ? '📱 QR' :
                       tx.payment_method === 'rfid' ? '🏷️ RFID' :
                       tx.payment_method === 'fast_tag' ? '🚀 Fast Tag' : '💵 Cash'}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`px-3 py-1 rounded-full text-xs ${
                      tx.payment_status === 'paid' ? 'bg-green-500/20 text-green-400' :
                      tx.payment_status === 'pending' ? 'bg-yellow-500/20 text-yellow-400' :
                      tx.payment_status === 'auto_pass' ? 'bg-red-500/20 text-red-400' :
                      'bg-red-500/20 text-red-400'
                    }`}>
                      {tx.payment_status === 'auto_pass' ? '🚑 Auto-Pass' : tx.payment_status}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-sm text-slate-400">
                    {new Date(tx.transaction_time).toLocaleString()}
                  </td>
                </motion.tr>
              ))}
            </tbody>
          </table>
        </div>
      </motion.div>

      {/* Transaction Modal */}
      <AnimatePresence>
        {showModal && (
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
              <h2 className="text-2xl font-bold mb-6">💳 New Transaction</h2>
              <form onSubmit={handleSubmit} className="space-y-4">
                <input
                  type="number"
                  placeholder="Vehicle ID"
                  value={form.vehicle_id}
                  onChange={e => setForm({...form, vehicle_id: e.target.value})}
                  required
                  className="w-full p-3 bg-slate-800/50 border border-slate-700 rounded-lg focus:border-blue-500 transition"
                />
                <input
                  type="number"
                  placeholder="Toll Lane ID"
                  value={form.toll_lane_id}
                  onChange={e => setForm({...form, toll_lane_id: e.target.value})}
                  required
                  className="w-full p-3 bg-slate-800/50 border border-slate-700 rounded-lg focus:border-blue-500 transition"
                />
                <select
                  value={form.payment_method}
                  onChange={e => setForm({...form, payment_method: e.target.value})}
                  className="w-full p-3 bg-slate-800/50 border border-slate-700 rounded-lg"
                >
                  <option value="cash">💵 Cash</option>
                  <option value="rfid">🏷️ RFID</option>
                  <option value="qr_code">📱 QR Code</option>
                  <option value="fast_tag">🚀 Fast Tag</option>
                </select>

                {/* QR Code Preview */}
                {form.payment_method === 'qr_code' && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="p-6 bg-white rounded-xl text-center"
                  >
                    <div className="text-6xl mb-2">📱</div>
                    <p className="text-slate-900 font-bold">Scan QR to Pay</p>
                  </motion.div>
                )}

                <div className="flex gap-4 pt-4">
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    type="submit"
                    className="flex-1 py-3 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 rounded-xl font-semibold"
                  >
                    Record Payment
                  </motion.button>
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    type="button"
                    onClick={() => setShowModal(false)}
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


