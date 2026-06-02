import { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import api from '../api/axios'
import { toast } from 'react-hot-toast'
import { QRCodeCanvas } from 'qrcode.react'
import { useLiveSystem } from '../contexts/LiveSystemContext'

export default function TransactionHistory() {
  const { systemSettings, formatCurrency } = useLiveSystem()
  const [transactions, setTransactions] = useState([])
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('all')
  const [selectedTransaction, setSelectedTransaction] = useState(null)
  const [showReceipt, setShowReceipt] = useState(false)
  const [selectedIds, setSelectedIds] = useState([])
  const [selectionMode, setSelectionMode] = useState(false)
  const longPressTimer = useRef(null)

  useEffect(() => {
    fetchTransactions()
  }, [])

  const fetchTransactions = async () => {
    try {
      const res = await api.get('/transactions')
      setTransactions(res.data)
    } catch (err) {
      toast.error('Failed to fetch transaction logs')
    }
  }

  const handleLongPressStart = (id) => {
    longPressTimer.current = setTimeout(() => {
      setSelectionMode(true)
      setSelectedIds([id])
      toast.success('Bulk Selection Mode Active')
    }, 700)
  }

  const handleLongPressEnd = () => {
    if (longPressTimer.current) clearTimeout(longPressTimer.current)
  }

  const toggleSelect = (id) => {
    if (selectedIds.includes(id)) {
      setSelectedIds(prev => prev.filter(item => item !== id))
    } else {
      setSelectedIds(prev => [...prev, id])
    }
  }

  const handleSelectAll = () => {
    if (selectedIds.length === filtered.length) {
      setSelectedIds([])
    } else {
      setSelectedIds(filtered.map(t => t.id))
    }
  }

  const deleteSelected = async () => {
    if (selectedIds.length === 0) return
    if (!confirm(`Permanently delete ${selectedIds.length} records?`)) return
    try {
      await api.post('/transactions/bulk-delete', { ids: selectedIds })
      setTransactions(prev => prev.filter(t => !selectedIds.includes(t.id)))
      setSelectedIds([])
      setSelectionMode(false)
      toast.success('Selected logs purged')
    } catch (err) {
      toast.error('Bulk deletion failed')
    }
  }

  const clearAll = async () => {
    if (!confirm('CRITICAL: Purge ALL transaction history? This cannot be undone.')) return
    try {
      await api.delete('/transactions/clear')
      setTransactions([])
      setSelectionMode(false)
      toast.success('All history wiped')
    } catch (err) {
      toast.error('Failed to clear logs')
    }
  }

  const filtered = transactions.filter(t => {
    const matchesSearch = t.vehicle_number.toLowerCase().includes(search.toLowerCase()) ||
                         t.receipt_number.toLowerCase().includes(search.toLowerCase())
    const matchesFilter = filter === 'all' || t.payment_method === filter
    return matchesSearch && matchesFilter
  })

  return (
    <div className="p-8 responsive-padding">
      <div className="flex justify-between items-center mb-8 flex-wrap gap-6">
        <div>
          <h1 className="text-4xl font-black gradient-text uppercase tracking-tighter">Command Logs</h1>
          <div className="flex items-center gap-3 mt-1">
             <p className="text-slate-500 text-sm font-bold tracking-widest uppercase">REAL-TIME TRANSACTION STREAM</p>
             <AnimatePresence>
               {selectionMode && (
                 <motion.div 
                   initial={{ opacity: 0, x: -10 }}
                   animate={{ opacity: 1, x: 0 }}
                   className="flex gap-2"
                 >
                   <button 
                     onClick={handleSelectAll}
                     className="px-3 py-1 bg-blue-600/20 text-blue-400 text-[10px] font-black uppercase rounded border border-blue-500/30 hover:bg-blue-600/30 transition-all"
                   >
                     {selectedIds.length === filtered.length ? 'Deselect All' : 'Select All'}
                   </button>
                   <button 
                     onClick={deleteSelected}
                     className="px-3 py-1 bg-red-600 hover:bg-red-500 text-white text-[10px] font-black uppercase rounded shadow-lg transition-all"
                   >
                     Purge Selected ({selectedIds.length})
                   </button>
                   <button 
                     onClick={clearAll}
                     className="px-3 py-1 bg-white/10 hover:bg-red-500 text-red-400 text-[10px] font-black uppercase rounded border border-red-500/30 transition-all"
                   >
                     Wipe All
                   </button>
                   <button 
                     onClick={() => { setSelectionMode(false); setSelectedIds([]); }}
                     className="px-3 py-1 bg-slate-700 hover:bg-slate-600 text-white text-[10px] font-black uppercase rounded transition-all"
                   >
                     Cancel
                   </button>
                 </motion.div>
               )}
             </AnimatePresence>
          </div>
        </div>
        
        <div className="flex gap-4">
           <select 
             value={filter}
             onChange={e => setFilter(e.target.value)}
             className="bg-slate-800/50 border border-slate-700 p-3 rounded-xl text-xs font-bold uppercase outline-none focus:border-blue-500"
           >
              <option value="all">All Methods</option>
              <option value="qr_code">QR Scans</option>
              <option value="rfid">RFID Tag</option>
              <option value="cash">Manual Cash</option>
           </select>
           <button 
             onClick={fetchTransactions}
             className="p-3 glass rounded-xl hover:bg-white/5"
           >
              🔄 Refresh
           </button>
        </div>
      </div>

      <div className="mb-6 relative">
         <input
           type="text"
           placeholder="Search vehicle plate, receipt ID, or lane..."
           value={search}
           onChange={e => setSearch(e.target.value)}
           className="w-full bg-slate-800/30 border border-white/5 p-4 pl-12 rounded-2xl focus:border-blue-500 transition-all font-bold text-sm"
         />
         <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500">🔍</span>
      </div>

      <div className="glass rounded-[32px] overflow-hidden border border-white/5 shadow-2xl">
        <div className="overflow-x-auto max-h-[700px] overflow-y-auto custom-scrollbar">
          <table className="w-full text-left">

            <thead>
              <tr className="bg-slate-800/40 border-b border-white/5">
                {selectionMode && <th className="px-6 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest w-10">Select</th>}
                {['Timestamp', 'Vehicle', 'Type', 'Amount', 'Method', 'Lane', 'Receipt'].map(h => (
                  <th key={h} className="px-6 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {filtered.map((t, i) => (
                <motion.tr
                  key={t.id}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.02 }}
                  onMouseDown={() => handleLongPressStart(t.id)}
                  onMouseUp={handleLongPressEnd}
                  onMouseLeave={handleLongPressEnd}
                  onTouchStart={() => handleLongPressStart(t.id)}
                  onTouchEnd={handleLongPressEnd}
                  onClick={() => selectionMode && toggleSelect(t.id)}
                  className={`hover:bg-white/[0.02] transition-colors group cursor-pointer select-none ${selectedIds.includes(t.id) ? 'bg-blue-500/10' : ''}`}
                >
                  {selectionMode && (
                    <td className="px-6 py-4">
                      <div className={`w-5 h-5 rounded border-2 flex items-center justify-center transition-all ${selectedIds.includes(t.id) ? 'bg-blue-500 border-blue-400' : 'border-slate-600'}`}>
                        {selectedIds.includes(t.id) && <span className="text-white text-[10px]">✓</span>}
                      </div>
                    </td>
                  )}
                  <td className="px-6 py-4">
                    <p className="text-xs font-bold text-white">{new Date(t.transaction_time).toLocaleDateString()}</p>
                    <p className="text-[10px] text-slate-500 font-mono">{new Date(t.transaction_time).toLocaleTimeString()}</p>
                  </td>
                  <td className="px-6 py-4">
                    <span className="px-3 py-1 bg-blue-500/10 text-blue-400 rounded-lg font-mono font-bold text-xs">
                      {t.vehicle_number}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-[10px] font-bold uppercase text-slate-400">
                    {t.vehicle_type}
                  </td>
                  <td className="px-6 py-4">
                    <span className="text-sm font-black text-green-400">{formatCurrency(t.amount)}</span>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`text-[9px] font-black uppercase px-2 py-1 rounded-md ${
                      t.payment_method === 'qr_code' ? 'bg-purple-500/10 text-purple-400' : 
                      t.payment_method === 'rfid' ? 'bg-blue-500/10 text-blue-400' : 'bg-slate-500/10 text-slate-400'
                    }`}>
                      {t.payment_method.replace('_', ' ')}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <span className="text-xs font-bold text-slate-300">LANE {t.lane_number}</span>
                  </td>
                   <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                       <span className="text-[10px] font-mono text-slate-500 group-hover:text-white transition-colors">{t.receipt_number}</span>
                       <button 
                         onClick={() => {
                           setSelectedTransaction(t);
                           setShowReceipt(true);
                         }}
                         className="text-blue-500 opacity-0 group-hover:opacity-100 transition-opacity p-2 hover:bg-blue-500/10 rounded-lg"
                       >
                         📥
                       </button>
                    </div>
                  </td>
                </motion.tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Real-life Toll Receipt Modal */}
      <AnimatePresence>
        {showReceipt && selectedTransaction && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[110] flex items-center justify-center p-4 overflow-y-auto"
          >
            <motion.div 
              initial={{ y: 100, rotateX: 20 }}
              animate={{ y: 0, rotateX: 0 }}
              className="bg-white text-black p-8 rounded-sm w-full max-w-[380px] shadow-2xl relative font-mono text-sm leading-tight"
              style={{ boxShadow: 'inset 0 0 40px rgba(0,0,0,0.05)' }}
            >
              {/* Receipt Header */}
              <div className="text-center space-y-1 mb-6 border-b-2 border-dashed border-black pb-4">
                 <h2 className="text-lg font-black tracking-tighter">{(systemSettings?.general_plaza_name || 'FASTTAG DIGITAL PLAZA').toUpperCase()}</h2>
                 <p className="text-[10px] font-bold">SECTOR-7A, SMART CITY EXPRESSWAY</p>
                 <p className="text-[10px]">GSTIN: 29AABCT1234F1Z1</p>
              </div>

              {/* Receipt Body */}
              <div className="space-y-3">
                 <div className="flex justify-between">
                    <span className="font-bold">RECIPT NO:</span>
                    <span className="font-black uppercase">{selectedTransaction.receipt_number || 'N/A'}</span>
                 </div>
                 <div className="flex justify-between">
                    <span>DATE:</span>
                    <span className="font-bold">{new Date(selectedTransaction.transaction_time).toLocaleDateString()}</span>
                 </div>
                 <div className="flex justify-between">
                    <span>TIME:</span>
                    <span className="font-bold">{new Date(selectedTransaction.transaction_time).toLocaleTimeString()}</span>
                 </div>
                 
                 <div className="border-t border-dashed border-black pt-3">
                    <div className="flex justify-between text-base">
                       <span className="font-black">VEHICLE NO:</span>
                       <span className="font-black uppercase">{selectedTransaction.vehicle_number}</span>
                    </div>
                    <div className="flex justify-between">
                       <span>CATEGORY:</span>
                       <span className="font-bold uppercase">{selectedTransaction.vehicle_type}</span>
                    </div>
                     <div className="flex justify-between">
                        <span>LANE:</span>
                        <span className="font-bold">LANE 0{selectedTransaction.lane_number || '1'}</span>
                     </div>
                  </div>

                  <div className="border-t-2 border-black pt-4 pb-2">
                     <div className="flex justify-between items-baseline">
                        <span className="text-xs">TOTAL FARE:</span>
                        <span className="text-2xl font-black italic">{formatCurrency(selectedTransaction.amount)}</span>
                     </div>
                    <div className="flex justify-between text-[10px] font-bold">
                       <span>PAYMENT MODE:</span>
                       <span className="uppercase">{selectedTransaction.payment_method?.replace('_', ' ')}</span>
                    </div>
                 </div>

                 <div className="bg-black/5 p-4 rounded flex flex-col items-center gap-2 border border-black/10">
                    <QRCodeCanvas value={selectedTransaction.receipt_number || 'VOID'} size={80} level="L" bgColor="#00000000" />
                    <p className="text-[9px] font-bold opacity-60">SCAN FOR VALIDATION</p>
                 </div>
              </div>

              {/* Receipt Footer */}
              <div className="mt-8 text-center space-y-2 pt-4 border-t-2 border-dashed border-black">
                 <p className="font-black text-xs">HAPPY JOURNEY - DRIVE SAFE</p>
                 <p className="text-[8px] opacity-70">Computer Generated Receipt. No Signature Required.</p>
                 
                 <div className="flex gap-2 mt-6 no-print">
                    <button 
                      onClick={() => window.print()} 
                      className="flex-1 bg-black text-white py-3 font-black text-[10px] uppercase tracking-tighter"
                    >
                      Print Receipt
                    </button>
                    <button 
                      onClick={() => setShowReceipt(false)} 
                      className="flex-1 bg-slate-200 py-3 font-black text-[10px] uppercase tracking-tighter"
                    >
                      Dismiss
                    </button>
                 </div>
              </div>

              {/* Thermal paper edge effect */}
              <div className="absolute -bottom-2 left-0 w-full flex overflow-hidden opacity-20">
                 {[...Array(20)].map((_, i) => (
                   <div key={i} className="min-w-[20px] h-4 bg-white rotate-45 -mt-2" />
                 ))}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
