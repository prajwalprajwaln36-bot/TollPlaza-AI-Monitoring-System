import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import api from '../api/axios'
import { toast } from 'react-hot-toast'
import { useLiveSystem } from '../contexts/LiveSystemContext'

export default function Wallet() {
  const { formatCurrency } = useLiveSystem()
  const [wallets, setWallets] = useState([])
  const [loading, setLoading] = useState(true)
  const [rechargeModal, setRechargeModal] = useState(null)
  const [rechargeHistory, setRechargeHistory] = useState([])
  const [historyVehicle, setHistoryVehicle] = useState(null)
  const [amount, setAmount] = useState('')

  // New Upgrade States for Cyberpunk Telemetry Modal
  const [historyLoading, setHistoryLoading] = useState(false)
  const [historyError, setHistoryError] = useState(null)
  const [historySearch, setHistorySearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [methodFilter, setMethodFilter] = useState('all')
  const [selectedReceipt, setSelectedReceipt] = useState(null)

  useEffect(() => {
    fetchWallets()
  }, [])

  // Listeners for ESC key keyboard binding
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setHistoryVehicle(null)
        setRechargeHistory([])
        setSelectedReceipt(null)
        setRechargeModal(null)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  // Real-time auto-refresh background trigger when modal is open
  useEffect(() => {
    let interval;
    if (historyVehicle) {
      interval = setInterval(() => {
        api.get(`/transactions/history/${historyVehicle.vehicle_id}`)
          .then(res => setRechargeHistory(res.data))
          .catch(err => console.error('Silent background telemetry refresh failed', err));
      }, 10000);
    }
    return () => clearInterval(interval);
  }, [historyVehicle]);

  const fetchWallets = async () => {
    try {
      const res = await api.get('/wallet/all')
      setWallets(res.data)
      setLoading(false)
    } catch (err) {
      toast.error('Failed to load wallets')
      setLoading(false)
    }
  }

  const fetchHistory = async (vehicleId) => {
    setHistoryLoading(true)
    setHistoryError(null)
    setRechargeHistory([]) // Clear previous history while loading
    try {
      const res = await api.get(`/transactions/history/${vehicleId}`)
      setRechargeHistory(res.data)
      setHistoryLoading(false)
    } catch (err) {
      console.error('Failed to fetch transaction history logs', err)
      setHistoryError('SYSTEM SYNC ERROR: Failed to retrieve transaction telemetry from the grid.')
      toast.error('Failed to load history logs')
      setHistoryLoading(false)
    }
  }

  const handleRecharge = async () => {
    if (!amount || amount <= 0) return toast.error('Enter valid amount')
    
    try {
      await api.post('/wallet/recharge', {
        vehicle_id: rechargeModal.vehicle_id,
        amount: parseFloat(amount)
      })
      toast.success('Recharge successful!')
      setRechargeModal(null)
      setAmount('')
      fetchWallets()
    } catch (err) {
      toast.error('Recharge failed')
    }
  }

  // Dynamic Search & Category Filtering
  const filteredHistory = rechargeHistory.filter(log => {
    const matchesSearch = 
      log.transaction_id?.toLowerCase().includes(historySearch.toLowerCase()) ||
      String(log.amount).includes(historySearch) ||
      log.vehicle_number?.toLowerCase().includes(historySearch.toLowerCase());
      
    const matchesStatus = statusFilter === 'all' || log.payment_status === statusFilter;
    const matchesMethod = methodFilter === 'all' || log.payment_method === methodFilter;
    
    return matchesSearch && matchesStatus && matchesMethod;
  });

  // CSV full history report export
  const handleExportCSV = () => {
    if (!rechargeHistory.length) return toast.error('No transactions to export')
    
    let csvContent = 'data:text/csv;charset=utf-8,' 
      + 'Transaction ID,Vehicle Number,Owner Name,Date & Time,Amount,Payment Method,Toll Lane,Entry Point,Remaining Balance,Status,AI Vetting,AI Confidence\n';
      
    rechargeHistory.forEach(tx => {
      csvContent += `"${tx.transaction_id}","${tx.vehicle_number}","${tx.owner_name}","${new Date(tx.transaction_time).toLocaleString()}","₹${tx.amount}","${tx.payment_method}","Lane ${tx.lane_number}","${tx.entry_details}","₹${tx.remaining_balance}","${tx.payment_status}","${tx.ai_fraud_status}","${tx.ai_fraud_score}%"\n`;
    });
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `TollReport_${historyVehicle.vehicle_number}_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success('CSV Report exported!');
  }

  // Individual Receipt Download
  const handleDownloadReceipt = (receipt) => {
    const data = `
==================================================
              TOLL PLAZA AI SYSTEM
          SECURE TRANSACTIONS TELEMETRY
==================================================
RECEIPT REF      : ${receipt.transaction_id}
VEHICLE NUMBER   : ${receipt.vehicle_number}
OWNER/CLIENT     : ${receipt.owner_name}
VEHICLE TYPE     : ${receipt.vehicle_type.toUpperCase()}
--------------------------------------------------
TRANSACTION TIME : ${new Date(receipt.transaction_time).toLocaleString()}
TOLL LANE SEC    : LANE ${receipt.lane_number} (${receipt.entry_details})
PAYMENT METHOD   : ${receipt.payment_method.toUpperCase()}
PAYMENT STATUS   : ${receipt.payment_status.toUpperCase()}
--------------------------------------------------
BASE TOLL FEE    : INR ${Number(receipt.base_amount || receipt.amount).toFixed(2)}
DISCOUNT APPLIED : INR ${Number(receipt.discount_amount || 0).toFixed(2)}
PENALTY SURCHARGE: INR ${Number(receipt.penalty_amount || 0).toFixed(2)}
--------------------------------------------------
FINAL PAID AMOUNT: INR ${Number(receipt.amount).toFixed(2)}
REMAINING WALLET : INR ${Number(receipt.remaining_balance).toFixed(2)}
--------------------------------------------------
AI THREAT VETTING: ${receipt.ai_fraud_status}
NEURAL SCORE     : ${receipt.ai_fraud_score}% CONFIDENCE
VERIFICATION SIG : [CRYPTOGRAPHIC_PASS_APPROVED]
==================================================
       Thank you for using TollPlaza SmartCity
==================================================
`;

    const blob = new Blob([data], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Receipt_${receipt.transaction_id}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`Receipt ${receipt.transaction_id} downloaded!`);
  }

  return (
    <div className="p-8 responsive-padding min-h-screen">
      {/* Header */}
      <div className="flex justify-between items-center mb-12 flex-wrap gap-4">
        <div>
          <h1 className="text-4xl font-black gradient-text uppercase tracking-tighter">FastTag Wallet</h1>
          <p className="text-slate-500 text-sm font-bold tracking-widest mt-1">SMART BALANCE MANAGEMENT</p>
        </div>
        <div className="flex gap-4">
           <div className="glass px-6 py-3 rounded-2xl border border-white/5">
              <p className="text-[10px] text-slate-500 font-bold uppercase mb-1">Total System Balance</p>
              <p className="text-2xl font-black text-blue-400">{formatCurrency(wallets.reduce((acc, w) => acc + parseFloat(w.balance), 0).toLocaleString())}</p>
           </div>
        </div>
      </div>

      {/* Wallet Cards Grid */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-40">
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
            className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full mb-4 shadow-[0_0_20px_rgba(59,130,246,0.3)]"
          />
          <p className="text-sm font-mono text-blue-500 uppercase tracking-widest animate-pulse">Syncing Wallets Grid...</p>
        </div>
      ) : wallets.length === 0 ? (
        <div className="text-center py-20 bg-black/20 rounded-3xl border border-white/5">
          <span className="text-4xl mb-4 block">💳</span>
          <p className="text-slate-400 font-black uppercase text-sm tracking-widest">No Active FASTag accounts Registered</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {wallets.map((wallet, i) => (
            <motion.div
              key={wallet.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
              className={`glass-premium p-6 rounded-3xl border border-white/5 relative overflow-hidden group ${wallet.balance < 100 ? 'shadow-[0_0_30px_rgba(239,68,68,0.15)] border-red-500/20' : 'hover:border-blue-500/30'}`}
            >
              {wallet.balance < 100 && (
                <div className="absolute top-4 right-4 flex items-center gap-2">
                   <span className="w-2 h-2 bg-red-500 rounded-full animate-ping" />
                   <span className="text-[10px] font-black text-red-500 uppercase">Low Balance</span>
                </div>
              )}

              <div className="flex justify-between items-start mb-6">
                <div>
                  <h3 className="text-lg font-black font-mono tracking-tighter">{wallet.vehicle_number}</h3>
                  <p className="text-xs text-slate-500 font-bold">{wallet.owner_name}</p>
                </div>
                <div className={`p-3 rounded-xl ${wallet.balance < 100 ? 'bg-red-500/10 text-red-400' : 'bg-blue-500/10 text-blue-400'}`}>
                  {wallet.vehicle_type === 'car' ? '🚗' : wallet.vehicle_type === 'bike' ? '🏍️' : wallet.vehicle_type === 'bus' ? '🚌' : '🚛'}
                </div>
              </div>

              <div className="space-y-4">
                <div className="bg-black/40 p-4 rounded-2xl border border-white/5">
                  <p className="text-[10px] text-slate-500 font-bold uppercase mb-1">Current Credit</p>
                  <div className="flex items-baseline gap-1">
                    <span className="text-3xl font-black">{formatCurrency(wallet.balance)}</span>
                    <span className="text-xs text-slate-600 font-bold">INR</span>
                  </div>
                </div>

                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setRechargeModal(wallet)}
                  className="w-full py-4 bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-500 hover:to-blue-400 rounded-2xl font-black text-sm uppercase tracking-widest shadow-lg shadow-blue-500/20 transition-all"
                >
                  Quick Recharge
                </motion.button>
                
                <button 
                  onClick={() => {
                    setHistoryVehicle(wallet);
                    fetchHistory(wallet.vehicle_id);
                  }}
                  className="w-full py-2.5 text-[10px] text-slate-500 hover:text-blue-400 font-black uppercase tracking-widest hover:bg-white/5 rounded-xl border border-transparent hover:border-white/5 transition-all"
                >
                  View History
                </button>
              </div>

              {/* Glass decoration */}
              <div className="absolute -bottom-10 -right-10 w-32 h-32 bg-blue-500/5 rounded-full blur-3xl pointer-events-none group-hover:bg-blue-500/10 transition-all" />
            </motion.div>
          ))}
        </div>
      )}

      {/* Cyberpunk Transaction History Overlay Modal */}
      <AnimatePresence>
        {historyVehicle && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/85 backdrop-blur-md z-[90] flex items-center justify-center p-4 overflow-y-auto"
            onClick={(e) => {
              if (e.target === e.currentTarget) {
                setHistoryVehicle(null);
                setRechargeHistory([]);
              }
            }}
          >
            <motion.div
              initial={{ scale: 0.9, y: 30, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.9, y: 30, opacity: 0 }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="glass-premium border border-blue-500/20 w-full max-w-4xl rounded-[32px] p-6 md:p-8 relative shadow-2xl overflow-hidden my-8"
            >
              {/* Laser Line Overlay */}
              <div className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-transparent via-cyan-500 to-transparent animate-pulse" />
              
              {/* Glowing Ambient Blobs */}
              <div className="absolute -top-20 -right-20 w-48 h-48 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />
              <div className="absolute -bottom-20 -left-20 w-48 h-48 bg-purple-500/10 rounded-full blur-3xl pointer-events-none" />

              {/* Modal Header */}
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6 border-b border-white/5 pb-6">
                <div>
                  <div className="flex items-center gap-3">
                    <h2 className="text-2xl md:text-3xl font-black uppercase tracking-tighter text-white">
                      Telemetry Logs
                    </h2>
                    <span className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-cyan-500/10 text-cyan-400 text-[10px] font-black tracking-widest uppercase border border-cyan-500/20">
                      <span className="w-1.5 h-1.5 rounded-full bg-cyan-500 animate-ping" />
                      Neural Sync
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 font-bold uppercase mt-1">
                    System logs for unit:{' '}
                    <span className="text-blue-400 font-mono tracking-normal">
                      {historyVehicle.vehicle_number}
                    </span>{' '}
                    ({historyVehicle.owner_name})
                  </p>
                </div>
                
                <div className="flex items-center gap-3 w-full md:w-auto">
                  <button
                    onClick={handleExportCSV}
                    className="px-4 py-2 text-xs font-black uppercase tracking-wider bg-white/5 border border-white/10 hover:bg-blue-600 hover:border-blue-400 rounded-xl transition-all flex items-center gap-2 text-white"
                  >
                    📥 Export Report
                  </button>

                  <button
                    onClick={() => {
                      setHistoryVehicle(null);
                      setRechargeHistory([]);
                    }}
                    className="p-3 bg-white/5 border border-white/10 hover:bg-white/10 text-slate-400 hover:text-white rounded-xl transition-colors font-bold ml-auto"
                  >
                    ✕
                  </button>
                </div>
              </div>

              {/* Search & Filters Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-6 bg-black/40 p-4 rounded-2xl border border-white/5">
                {/* Search */}
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500">🔍</span>
                  <input
                    type="text"
                    value={historySearch}
                    onChange={(e) => setHistorySearch(e.target.value)}
                    placeholder="Search TXN ID / Amount"
                    className="w-full bg-black/50 border border-white/5 rounded-xl pl-9 pr-4 py-2.5 text-xs text-white focus:border-blue-500 transition-all font-mono"
                  />
                </div>

                {/* Status Filter */}
                <div>
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="w-full bg-black/50 border border-white/5 rounded-xl px-3 py-2.5 text-xs text-slate-300 focus:border-blue-500 transition-all font-black uppercase tracking-widest cursor-pointer"
                  >
                    <option value="all">🚦 All Statuses</option>
                    <option value="paid">Paid</option>
                    <option value="pending">Pending</option>
                    <option value="failed">Failed</option>
                    <option value="auto_pass">Auto Pass</option>
                  </select>
                </div>

                {/* Method Filter */}
                <div>
                  <select
                    value={methodFilter}
                    onChange={(e) => setMethodFilter(e.target.value)}
                    className="w-full bg-black/50 border border-white/5 rounded-xl px-3 py-2.5 text-xs text-slate-300 focus:border-blue-500 transition-all font-black uppercase tracking-widest cursor-pointer"
                  >
                    <option value="all">💳 All Methods</option>
                    <option value="fast_tag">FastTag</option>
                    <option value="rfid">RFID Tag</option>
                    <option value="qr_code">QR Pass</option>
                    <option value="cash">Cash Pay</option>
                  </select>
                </div>
              </div>

              {/* Dynamic Sparkline Expenditure Chart */}
              {rechargeHistory.length > 0 && !historyLoading && !historyError && (
                <div className="mb-6 bg-black/40 border border-white/5 p-4 rounded-3xl relative overflow-hidden">
                  <div className="flex justify-between items-center mb-2">
                     <p className="text-[10px] text-slate-500 font-black uppercase tracking-widest">Analytics Flow (Last 10 Settlements)</p>
                     <p className="text-[10px] text-cyan-400 font-bold uppercase">AI Expenditure Trendline</p>
                  </div>
                  <div className="h-16 w-full flex items-end">
                    <svg className="w-full h-full" viewBox="0 0 500 60" preserveAspectRatio="none">
                      <defs>
                        <linearGradient id="chartGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.4" />
                          <stop offset="100%" stopColor="#3b82f6" stopOpacity="0.0" />
                        </linearGradient>
                      </defs>
                      {(() => {
                        const maxTx = [...rechargeHistory].slice(0, 10);
                        if (maxTx.length < 2) {
                          return (
                            <text x="250" y="35" fill="#475569" textAnchor="middle" className="text-[10px] font-black uppercase tracking-widest font-mono">
                              Insufficient data points to build trend chart
                            </text>
                          );
                        }
                        const maxVal = Math.max(...maxTx.map(t => parseFloat(t.amount) || 20), 100);
                        const coords = maxTx.reverse().map((t, idx) => {
                          const x = (idx / (maxTx.length - 1)) * 500;
                          const val = parseFloat(t.amount) || 0;
                          const y = 60 - ((val / maxVal) * 40 + 10);
                          return { x, y };
                        });
                        const pathD = `M ${coords[0].x} ${coords[0].y} ` + coords.slice(1).map(c => `L ${c.x} ${c.y}`).join(' ');
                        const areaD = `${pathD} L ${coords[coords.length - 1].x} 60 L ${coords[0].x} 60 Z`;
                        return (
                          <>
                            <path d={areaD} fill="url(#chartGrad)" />
                            <path d={pathD} fill="none" stroke="#3b82f6" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                            {coords.map((c, i) => (
                              <circle key={i} cx={c.x} cy={c.y} r="3" fill="#60a5fa" stroke="#000" strokeWidth="1" />
                            ))}
                          </>
                        );
                      })()}
                    </svg>
                  </div>
                </div>
              )}

              {/* Transactions List Container */}
              <div className="max-h-[380px] overflow-y-auto space-y-3 pr-2 custom-scrollbar">
                {historyLoading ? (
                  <div className="flex flex-col items-center justify-center py-20">
                    <motion.div
                      animate={{ rotate: 360 }}
                      transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                      className="w-10 h-10 border-2 border-cyan-500 border-t-transparent rounded-full mb-4 shadow-[0_0_15px_rgba(6,182,212,0.2)]"
                    />
                    <p className="text-[10px] text-cyan-400 font-black tracking-widest uppercase animate-pulse">Syncing transactions database...</p>
                  </div>
                ) : historyError ? (
                  <div className="flex flex-col items-center justify-center py-16 text-center">
                    <span className="text-3xl mb-3">⚠️</span>
                    <p className="text-red-400 font-bold uppercase tracking-tighter text-sm">{historyError}</p>
                    <button
                      onClick={() => fetchHistory(historyVehicle.vehicle_id)}
                      className="mt-4 px-4 py-2 text-xs bg-red-500/10 border border-red-500/20 text-red-400 rounded-xl hover:bg-red-500/20 transition-all font-black uppercase tracking-widest"
                    >
                      Retry Connection
                    </button>
                  </div>
                ) : filteredHistory.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-16 text-center border border-white/5 rounded-2xl bg-black/20">
                    <span className="text-3xl mb-3">📂</span>
                    <p className="text-slate-500 font-black tracking-widest uppercase text-xs">No matching transaction logs found.</p>
                    <p className="text-[10px] text-slate-600 font-bold uppercase mt-1">Try expanding search query or adjusting active filters</p>
                  </div>
                ) : (
                  filteredHistory.map((log, i) => (
                    <motion.div
                      key={log.id}
                      initial={{ x: -20, opacity: 0 }}
                      animate={{ x: 0, opacity: 1 }}
                      transition={{ delay: Math.min(i * 0.04, 0.4) }}
                      className="bg-black/35 border border-white/5 p-4 rounded-2xl flex flex-col md:flex-row justify-between items-start md:items-center gap-4 hover:border-blue-500/30 hover:bg-white/5 transition-all relative group"
                    >
                      {/* Left Side Info */}
                      <div className="flex items-center gap-4 w-full md:w-auto">
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-sm font-black border ${
                          log.payment_status === 'failed' 
                            ? 'bg-red-500/10 text-red-400 border-red-500/20' 
                            : log.is_emergency_pass 
                              ? 'bg-purple-500/10 text-purple-400 border-purple-500/20' 
                              : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                        }`}>
                          {log.payment_status === 'failed' ? '❌' : log.is_emergency_pass ? '🚨' : '✓'}
                        </div>
                        
                        <div className="flex-1 md:flex-none">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-sm font-bold text-white font-mono">{log.transaction_id}</span>
                            <span className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider ${
                              log.payment_status === 'paid' 
                                ? 'bg-green-500/10 text-green-400 border border-green-500/20' 
                                : log.payment_status === 'pending'
                                  ? 'bg-yellow-500/10 text-yellow-400 border border-yellow-500/20'
                                  : log.payment_status === 'failed'
                                    ? 'bg-red-500/10 text-red-400 border border-red-500/20'
                                    : 'bg-purple-500/10 text-purple-400 border border-purple-500/20'
                            }`}>
                              {log.payment_status.replace('_', ' ')}
                            </span>
                            
                            <span className="px-2 py-0.5 rounded-full bg-white/5 border border-white/10 text-slate-400 text-[9px] font-black uppercase tracking-wider font-mono">
                              {log.payment_method.toUpperCase()}
                            </span>
                          </div>
                          
                          <p className="text-[10px] text-slate-500 font-bold uppercase mt-1 tracking-wider">
                            Lane {log.lane_number} | {log.entry_details}
                          </p>
                        </div>
                      </div>

                      {/* Right Side Info */}
                      <div className="flex items-center justify-between md:justify-end gap-6 w-full md:w-auto border-t md:border-t-0 border-white/5 pt-3 md:pt-0">
                        {/* AI Fraud Badge */}
                        <div className="text-left md:text-right hidden sm:block">
                          <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase tracking-widest ${
                            log.ai_fraud_status === 'SECURE' 
                              ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' 
                              : log.ai_fraud_status === 'HIGH RISK'
                                ? 'bg-red-500/15 text-red-500 border border-red-500/30 animate-pulse'
                                : 'bg-blue-500/10 text-blue-400 border border-blue-500/20'
                          }`}>
                            🛡️ {log.ai_fraud_status} ({log.ai_fraud_score}%)
                          </span>
                          <p className="text-[9px] text-slate-600 font-black uppercase mt-1 tracking-widest">AI Threat Vetting</p>
                        </div>

                        {/* Amount & Remaining Balance */}
                        <div className="text-right">
                          <p className="text-base font-black text-blue-400 italic">
                            ₹{Number(log.amount).toFixed(2)}
                          </p>
                          <p className="text-[9px] text-slate-500 font-black uppercase mt-0.5">
                            Bal: ₹{Number(log.remaining_balance).toFixed(2)}
                          </p>
                        </div>

                        {/* Invoice Receipt Trigger */}
                        <button
                          onClick={() => setSelectedReceipt(log)}
                          className="px-3.5 py-2 text-[10px] font-black uppercase bg-white/5 border border-white/10 hover:bg-blue-500/10 hover:border-blue-500/30 hover:text-blue-400 rounded-xl transition-all text-white"
                        >
                          Receipt
                        </button>
                      </div>
                    </motion.div>
                  ))
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Cyberpunk Receipt Ticket Overlay Modal */}
      <AnimatePresence>
        {selectedReceipt && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/90 backdrop-blur-md z-[110] flex items-center justify-center p-4"
            onClick={(e) => {
              if (e.target === e.currentTarget) setSelectedReceipt(null);
            }}
          >
            <motion.div
              initial={{ scale: 0.9, rotate: -1, y: 30 }}
              animate={{ scale: 1, rotate: 0, y: 0 }}
              exit={{ scale: 0.9, rotate: 1, y: 30 }}
              className="w-full max-w-md bg-zinc-950 border border-yellow-500/30 rounded-3xl p-6 relative shadow-[0_0_50px_rgba(234,179,8,0.15)] text-slate-300 font-mono text-sm leading-relaxed overflow-hidden"
            >
              {/* Ticket Notches */}
              <div className="absolute top-1/2 -left-3 w-6 h-6 bg-[#0a0e1a] rounded-full border border-yellow-500/30" />
              <div className="absolute top-1/2 -right-3 w-6 h-6 bg-[#0a0e1a] rounded-full border border-yellow-500/30" />
              
              <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-yellow-500 via-orange-500 to-yellow-500 animate-pulse" />

              <div className="text-center mb-6">
                <h3 className="text-lg font-black text-white uppercase tracking-tighter">Toll Settlement</h3>
                <p className="text-[10px] text-slate-500 font-bold uppercase mt-1">SECURE TRANSACTION RECEIPT</p>
              </div>

              <div className="space-y-3.5 text-xs">
                <div className="flex justify-between border-b border-white/5 pb-2">
                  <span className="text-slate-500 font-bold uppercase">Receipt Ref</span>
                  <span className="text-white font-bold">{selectedReceipt.transaction_id}</span>
                </div>
                <div className="flex justify-between border-b border-white/5 pb-2">
                  <span className="text-slate-500 font-bold uppercase">Plate ID</span>
                  <span className="text-cyan-400 font-bold">{selectedReceipt.vehicle_number}</span>
                </div>
                <div className="flex justify-between border-b border-white/5 pb-2">
                  <span className="text-slate-500 font-bold uppercase">Owner</span>
                  <span className="text-white font-bold">{selectedReceipt.owner_name}</span>
                </div>
                <div className="flex justify-between border-b border-white/5 pb-2">
                  <span className="text-slate-500 font-bold uppercase">Toll Lane</span>
                  <span className="text-white font-bold">Lane {selectedReceipt.lane_number}</span>
                </div>
                <div className="flex justify-between border-b border-white/5 pb-2">
                  <span className="text-slate-500 font-bold uppercase">Checkpoint</span>
                  <span className="text-white font-bold">{selectedReceipt.entry_details}</span>
                </div>
                <div className="flex justify-between border-b border-white/5 pb-2">
                  <span className="text-slate-500 font-bold uppercase">Payment Type</span>
                  <span className="text-blue-400 font-bold uppercase">{selectedReceipt.payment_method.replace('_', ' ')}</span>
                </div>
                <div className="flex justify-between border-b border-white/5 pb-2">
                  <span className="text-slate-500 font-bold uppercase">Status</span>
                  <span className="text-green-400 font-bold uppercase">{selectedReceipt.payment_status}</span>
                </div>
                <div className="flex justify-between border-b border-white/5 pb-2">
                  <span className="text-slate-500 font-bold uppercase">Remaining Balance</span>
                  <span className="text-white font-bold">₹{selectedReceipt.remaining_balance}</span>
                </div>
                
                <div className="bg-yellow-500/5 border border-yellow-500/10 p-3 rounded-xl mt-4">
                  <div className="flex justify-between text-xs text-yellow-400">
                    <span className="uppercase font-bold">Final Settlement</span>
                    <span className="text-sm font-black">₹{Number(selectedReceipt.amount).toFixed(2)}</span>
                  </div>
                </div>

                <div className="text-[10px] text-slate-500 text-center border-t border-dashed border-white/10 pt-4 mt-6">
                  <p>🛡️ AI VETTED: {selectedReceipt.ai_fraud_status} ({selectedReceipt.ai_fraud_score}% Score)</p>
                  <p className="mt-1 font-mono tracking-tighter">VERIFICATION: [CRYPTOGRAPHIC_PASS]</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 mt-6">
                <button
                  onClick={() => handleDownloadReceipt(selectedReceipt)}
                  className="py-3 bg-gradient-to-r from-yellow-600 to-yellow-500 text-black font-black uppercase text-xs rounded-xl shadow-lg shadow-yellow-500/15"
                >
                  Download Receipt
                </button>
                <button
                  onClick={() => setSelectedReceipt(null)}
                  className="py-3 bg-white/5 border border-white/10 hover:bg-white/10 font-bold uppercase text-xs rounded-xl transition-colors text-white"
                >
                  Close Receipt
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Recharge Modal */}
      <AnimatePresence>
        {rechargeModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/80 backdrop-blur-md z-[100] flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              className="glass p-8 rounded-[40px] border border-white/10 w-full max-w-md shadow-2xl"
            >
              <div className="flex justify-between items-center mb-8">
                 <div>
                    <h2 className="text-2xl font-black uppercase tracking-tighter text-white">Recharge Portal</h2>
                    <p className="text-xs text-blue-400 font-bold tracking-widest uppercase">{rechargeModal.vehicle_number}</p>
                 </div>
                 <button onClick={() => setRechargeModal(null)} className="p-2 hover:bg-white/5 rounded-full text-white">✕</button>
              </div>

              <div className="space-y-6">
                <div className="grid grid-cols-3 gap-3">
                  {[200, 500, 1000].map(val => (
                    <button
                      key={val}
                      onClick={() => setAmount(val.toString())}
                      className="py-3 px-2 bg-white/5 border border-white/5 rounded-2xl text-sm font-bold text-white hover:bg-blue-600 hover:border-blue-400 transition-all"
                    >
                      {formatCurrency(val)}
                    </button>
                  ))}
                </div>

                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 font-black">{formatCurrency('').trim()}</span>
                  <input
                    type="number"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="Enter Custom Amount"
                    className="w-full bg-black/60 border border-white/5 p-5 pl-8 rounded-2xl text-white focus:border-blue-500 transition-all font-black text-xl"
                  />
                </div>

                <div className="bg-blue-500/5 p-6 rounded-3xl border border-blue-500/10">
                   <div className="flex justify-between items-center mb-2">
                      <span className="text-[10px] text-slate-500 font-bold uppercase">Current</span>
                      <span className="text-sm font-black text-white">{formatCurrency(rechargeModal.balance)}</span>
                   </div>
                   <div className="flex justify-between items-center text-blue-400">
                      <span className="text-[10px] font-bold uppercase">After Recharge</span>
                      <span className="text-xl font-black tracking-tighter">{formatCurrency(parseFloat(rechargeModal.balance) + (parseFloat(amount) || 0))}</span>
                   </div>
                </div>

                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={handleRecharge}
                  className="w-full py-5 bg-blue-600 hover:bg-blue-500 text-white rounded-3xl font-black text-lg shadow-xl shadow-blue-500/30 transition-all"
                >
                  CONFIRM PAYMENT
                </motion.button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
