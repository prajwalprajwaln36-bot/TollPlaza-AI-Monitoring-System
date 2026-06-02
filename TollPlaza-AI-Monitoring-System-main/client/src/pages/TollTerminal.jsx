import { useState, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import api from '../api/axios'
import { toast } from 'react-hot-toast'
import { useLiveSystem } from '../contexts/LiveSystemContext'

export default function TollTerminal() {
  const { refreshSystemData, systemSettings, formatCurrency } = useLiveSystem();
  const [cameras, setCameras] = useState([])
  const [lanes, setLanes] = useState([])
  const [selectedCamera, setSelectedCamera] = useState('')
  const [selectedLane, setSelectedLane] = useState('1')
  
  const [status, setStatus] = useState('idle') // idle, scanning, detected, processing, success, error
  const [detectedVehicle, setDetectedVehicle] = useState(null)
  const [paymentMode, setPaymentMode] = useState(null)
  
  const [cashDetails, setCashDetails] = useState({ received: '', returned: 0 })
  const [isBarrierOpen, setIsBarrierOpen] = useState(false)
  const [receipt, setReceipt] = useState(null)
  const [recentTransactions, setRecentTransactions] = useState([])

  const fetchTerminalData = useCallback(async () => {
    try {
      const [camRes, laneRes, transRes] = await Promise.all([
        api.get('/cameras'),
        api.get('/toll-lanes'),
        api.get('/transactions')
      ])
      setCameras(camRes.data)
      setLanes(laneRes.data)
      setRecentTransactions(transRes.data.slice(0, 5))
      
      if (camRes.data.length > 0 && !selectedCamera) setSelectedCamera(camRes.data[0].camera_id)
    } catch (err) {
      console.error('Failed to load terminal data')
    }
  }, [selectedCamera])

  useEffect(() => {
    fetchTerminalData()
    const interval = setInterval(fetchTerminalData, 10000)
    return () => clearInterval(interval)
  }, [fetchTerminalData])

  const handleScan = async () => {
    if (systemSettings?.rfid_enabled === 'false') {
      toast.error('Administrative Blockade: RFID ANPR scanning is currently disabled.');
      return;
    }
    setStatus('scanning')
    setDetectedVehicle(null)
    setPaymentMode(null)
    setReceipt(null)
    setIsBarrierOpen(false)

    try {
      const res = await api.post('/anpr/detect', { camera_id: selectedCamera })
      await new Promise(r => setTimeout(r, 1500))
      
      if (res.data.match_status === 'blacklisted') {
        setDetectedVehicle(res.data)
        setStatus('error')
        toast.error('VEHICLE BLACKLISTED! ALERT SENT!')
      } else {
        setDetectedVehicle(res.data)
        setStatus('detected')
        toast.success('Vehicle Detected')
      }

    } catch (err) {
      setStatus('idle')
      toast.error('Scanner malfunction')
    }
  }

  const handlePayment = async () => {
    if (!detectedVehicle || !paymentMode) return
    
    setStatus('processing')
    
    try {
      const payload = {
        vehicle_id: detectedVehicle.detected_plate,
        toll_lane_id: selectedLane,
        payment_method: paymentMode,
        cash_received: paymentMode === 'cash' ? cashDetails.received : 0,
        cash_returned: paymentMode === 'cash' ? cashDetails.returned : 0,
        transaction_reference: (paymentMode !== 'cash' && paymentMode !== 'fast_tag') ? `TERM-${Date.now()}` : null
      }

      const res = await api.post('/transactions', payload)
      
      setStatus('success')
      setIsBarrierOpen(true)
      setReceipt(res.data)
      toast.success('Transaction Completed!')
      
      // Sync global system
      refreshSystemData();
      fetchTerminalData();

      // Auto close barrier after 5 seconds
      setTimeout(() => setIsBarrierOpen(false), 5000)
    } catch (err) {
      setStatus('detected')
      toast.error(err.response?.data?.message || 'Payment failed')
    }
  }

  const calculateReturn = (received) => {
    const amount = detectedVehicle?.vehicle?.toll_amount || 80
    const returned = Math.max(0, received - amount)
    setCashDetails({ received, returned })
  }

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="p-8 max-w-7xl mx-auto min-h-screen">
      <header className="mb-10 flex justify-between items-end border-b border-white/5 pb-6">
        <div>
          <h1 className="text-4xl font-black gradient-text uppercase tracking-tighter italic">Smart Payment Terminal</h1>
          <p className="text-slate-500 text-xs font-bold tracking-[0.3em] mt-1 uppercase">Operational Control Unit V10.2</p>
        </div>
        <div className="flex gap-8">
           <div className="text-right">
              <p className="text-[10px] text-slate-500 font-black uppercase tracking-widest">Capture Node</p>
              <select 
                value={selectedCamera} 
                onChange={e => setSelectedCamera(e.target.value)}
                className="bg-transparent text-white font-mono font-bold outline-none border-b border-white/10 text-sm py-1"
              >
                {cameras.map(c => <option key={c.id} value={c.camera_id} className="bg-slate-900">[{c.camera_type.toUpperCase()}] {c.location}</option>)}
              </select>
           </div>
           <div className="text-right">
              <p className="text-[10px] text-slate-500 font-black uppercase tracking-widest">Active Lane</p>
              <select 
                value={selectedLane} 
                onChange={e => setSelectedLane(e.target.value)}
                className="bg-transparent text-blue-400 font-mono font-bold outline-none border-b border-blue-500/20 text-sm py-1"
              >
                {lanes.map(l => <option key={l.id} value={l.id} className="bg-slate-900">Node 0{l.lane_number}</option>)}
              </select>
           </div>
        </div>
      </header>

      <div className="grid lg:grid-cols-12 gap-8">
        {/* Scanning & Visual Area */}
        <div className="lg:col-span-7 space-y-6">
          <div className="lane-card-premium p-6 rounded-[32px] border border-white/5 relative overflow-hidden aspect-video shadow-2xl">
            <div className="absolute inset-0 cyber-grid opacity-10" />
            
            <div className="absolute inset-0 bg-slate-950/80 flex items-center justify-center">
              {status === 'idle' && (
                <div className="text-center group">
                  <div className="text-6xl mb-4 animate-bounce">📸</div>
                  <p className="text-slate-500 font-black text-[10px] uppercase tracking-[0.4em] group-hover:text-blue-400 transition-colors">Waiting for Vehicle Approach...</p>
                </div>
              )}
              
              {status === 'scanning' && (
                <div className="w-full h-full relative flex items-center justify-center">
                  <div className="absolute inset-0 scanning-line" />
                  <motion.div animate={{ opacity: [0.3, 1, 0.3] }} transition={{ repeat: Infinity }} className="text-blue-500/20 text-7xl font-black italic">DETECTING</motion.div>
                </div>
              )}

              {detectedVehicle && status === 'detected' && (
                 <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="text-center z-10">
                    <div className="glass bg-blue-500/5 px-12 py-6 rounded-3xl border border-blue-500/30 shadow-[0_0_50px_rgba(59,130,246,0.15)] backdrop-blur-md">
                       <p className="text-[10px] text-blue-400 font-black uppercase mb-2 tracking-[0.2em]">Neural Network Match</p>
                       <p className="text-6xl font-mono font-black text-white tracking-[0.2em]">{detectedVehicle.detected_plate}</p>
                       <div className="mt-4 flex justify-center gap-4">
                          <span className="text-[10px] bg-white/5 px-2 py-1 rounded font-bold">CONFIDENCE: {detectedVehicle.confidence}%</span>
                          <span className="text-[10px] bg-green-500/10 text-green-400 px-2 py-1 rounded font-bold uppercase">{detectedVehicle.match_status}</span>
                       </div>
                    </div>
                 </motion.div>
              )}

              {status === 'error' && (
                  <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="text-center z-10 p-6">
                     <div className="glass bg-red-500/20 px-12 py-10 rounded-[3rem] border border-red-500/50 shadow-[0_0_100px_rgba(239,68,68,0.2)] backdrop-blur-xl max-w-md">
                        <div className="text-7xl mb-6 animate-pulse">🚫</div>
                        <p className="text-xs text-red-400 font-black uppercase mb-2 tracking-[0.3em]">Terminal Lockdown</p>
                        <p className="text-4xl font-mono font-black text-white tracking-widest mb-4">{detectedVehicle?.detected_plate || 'BLACKLISTED'}</p>
                        <div className="p-4 bg-black/40 rounded-2xl border border-red-500/20 mb-6">
                           <p className="text-[10px] text-red-500 font-black uppercase tracking-widest">Security Protocol 99-A Triggered</p>
                           <p className="text-[9px] text-slate-400 font-bold mt-1 uppercase">Vehicle matches high-risk database profile</p>
                        </div>
                        <button 
                          onClick={() => {
                            setStatus('idle')
                            setDetectedVehicle(null)
                          }}
                          className="w-full py-4 bg-red-600 hover:bg-red-500 text-white rounded-2xl text-[10px] font-black uppercase tracking-[0.3em] transition-all shadow-xl shadow-red-500/20"
                        >
                          Reset Terminal Alert
                        </button>
                     </div>
                  </motion.div>
              )}

            </div>

            <div className="absolute top-6 left-6 flex gap-3">
              <span className="px-3 py-1.5 bg-red-500/20 text-red-500 text-[9px] font-black uppercase rounded-lg border border-red-500/30 animate-pulse flex items-center gap-2">
                 <span className="w-1.5 h-1.5 bg-red-500 rounded-full" /> LIVE FEED
              </span>
              <span className="px-3 py-1.5 bg-blue-500/10 text-blue-400 text-[9px] font-black uppercase rounded-lg border border-white/5 font-mono">NODE_{selectedCamera}</span>
              {systemSettings?.rfid_enabled === 'false' && (
                <span className="px-3 py-1.5 bg-amber-500/20 text-amber-500 text-[9px] font-black uppercase rounded-lg border border-amber-500/30 animate-pulse">RFID OFFLINE</span>
              )}
            </div>

            <div className="absolute bottom-6 right-6">
               <div className="flex items-center gap-4">
                  <div className={`w-3 h-3 rounded-full ${isBarrierOpen ? 'bg-green-500 shadow-[0_0_20px_#22c55e]' : 'bg-red-500 shadow-[0_0_20px_#ef4444]'}`} />
                  <span className="text-[10px] font-black uppercase text-white tracking-widest italic">Barrier {isBarrierOpen ? 'Deactivated' : 'Active'}</span>
               </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-6">
             <motion.button 
               whileHover={{ scale: 1.02, y: -2 }}
               whileTap={{ scale: 0.98 }}
               onClick={handleScan}
               disabled={status === 'scanning' || status === 'detected'}
               className="py-6 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 disabled:opacity-30 rounded-[2rem] font-black text-[10px] uppercase tracking-[0.3em] shadow-2xl shadow-blue-500/20 transition-all border border-blue-400/20 text-white"
             >
                Initialize Scanner
             </motion.button>
             <motion.button 
               whileHover={{ scale: 1.02, y: -2 }}
               whileTap={{ scale: 0.98 }}
               onClick={() => {
                 setStatus('idle')
                 setDetectedVehicle(null)
                 setReceipt(null)
                 setIsBarrierOpen(false)
                 setPaymentMode(null)
               }}
               className="py-6 glass bg-white/5 hover:bg-white/10 rounded-[2rem] font-black text-[10px] uppercase tracking-[0.3em] transition-all border border-white/10 text-slate-400"
             >
                Reset Terminal
             </motion.button>
          </div>
        </div>

        {/* Control Area */}
        <div className="lg:col-span-5">
          <AnimatePresence mode="wait">
            {status === 'detected' || status === 'processing' || status === 'success' ? (
              <motion.div 
                key="payment"
                initial={{ x: 30, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                exit={{ x: -30, opacity: 0 }}
                className="glass-premium p-10 rounded-[48px] border border-white/5 space-y-10 relative overflow-hidden"
              >
                <div className="absolute -top-24 -right-24 w-48 h-48 bg-blue-500/10 rounded-full blur-3xl" />
                
                <div className="relative space-y-2">
                  <p className="text-[10px] font-black text-blue-500 uppercase tracking-widest italic">Analysis Result</p>
                  <div className="flex justify-between items-end">
                     <h3 className="text-4xl font-black text-white italic tracking-tighter uppercase">{detectedVehicle?.vehicle?.vehicle_type || 'Unknown'}</h3>
                     <div className="text-right">
                        <p className="text-[9px] font-black text-blue-500 uppercase tracking-widest mb-1 animate-pulse">Smart Fee Active</p>
                        <span className="text-3xl font-black text-blue-400 italic">{formatCurrency(detectedVehicle?.vehicle?.toll_amount || 80)}</span>
                     </div>
                  </div>

                  <p className="text-xs text-slate-500 font-bold uppercase tracking-widest">ID: {detectedVehicle?.vehicle?.id || 'UNREGISTERED'}</p>
                </div>

                {!paymentMode && status === 'detected' && (
                   <div className="space-y-6">
                      <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest italic">Choose Settlement Protocol</p>
                      <div className="grid grid-cols-2 gap-4">
                         {[
                           { 
                             id: 'cash', 
                             label: 'Manual Cash', 
                             icon: '💵', 
                             desc: 'Cashier-assisted physical tender & return calculation',
                             borderHover: 'group-hover:border-emerald-500/30',
                             iconBg: 'bg-emerald-500/5 border-emerald-500/20 group-hover:bg-emerald-500/15 group-hover:border-emerald-500/30 group-hover:shadow-[0_0_15px_rgba(16,185,129,0.25)]',
                             textColor: 'group-hover:text-emerald-400',
                             glowClass: 'hover:shadow-[0_0_30px_rgba(16,185,129,0.05)]',
                             enabled: systemSettings?.payment_cash_enabled !== 'false'
                           },
                           { 
                             id: 'fast_tag', 
                             label: 'Cloud Wallet', 
                             icon: '🚀', 
                             desc: 'RFID transponder validation & auto cloud deduction',
                             borderHover: 'group-hover:border-purple-500/30',
                             iconBg: 'bg-purple-500/5 border-purple-500/20 group-hover:bg-purple-500/15 group-hover:border-purple-500/30 group-hover:shadow-[0_0_15px_rgba(139,92,246,0.25)]',
                             textColor: 'group-hover:text-purple-400',
                             glowClass: 'hover:shadow-[0_0_30px_rgba(139,92,246,0.05)]',
                             enabled: systemSettings?.payment_wallet_enabled !== 'false'
                           },
                           { 
                             id: 'upi', 
                             label: 'Neural UPI', 
                             icon: '📱', 
                             desc: 'Instant secure mobile QR code scanner uplink',
                             borderHover: 'group-hover:border-cyan-500/30',
                             iconBg: 'bg-cyan-500/5 border-cyan-500/20 group-hover:bg-cyan-500/15 group-hover:border-cyan-500/30 group-hover:shadow-[0_0_15px_rgba(6,182,212,0.25)]',
                             textColor: 'group-hover:text-cyan-400',
                             glowClass: 'hover:shadow-[0_0_30px_rgba(6,182,212,0.05)]',
                             enabled: systemSettings?.payment_upi_enabled !== 'false'
                           },
                           { 
                             id: 'card', 
                             label: 'Biometric Card', 
                             icon: '💳', 
                             desc: 'Contactless chip scan & biometric verification',
                             borderHover: 'group-hover:border-amber-500/30',
                             iconBg: 'bg-amber-500/5 border-amber-500/20 group-hover:bg-amber-500/15 group-hover:border-amber-500/30 group-hover:shadow-[0_0_15px_rgba(245,158,11,0.25)]',
                             textColor: 'group-hover:text-amber-400',
                             glowClass: 'hover:shadow-[0_0_30px_rgba(245,158,11,0.05)]',
                             enabled: systemSettings?.payment_card_enabled !== 'false'
                           }
                         ].filter(mode => mode.enabled).map(mode => (
                            <motion.button 
                              key={mode.id}
                              whileHover={{ scale: 1.03, y: -2 }}
                              whileTap={{ scale: 0.97 }}
                              onClick={() => setPaymentMode(mode.id)}
                              className={`p-6 glass border border-white/5 rounded-[24px] text-left group transition-all duration-300 relative overflow-hidden flex flex-col justify-between h-[155px] ${mode.borderHover} ${mode.glowClass}`}
                            >
                               {/* Subtle inside gradient background */}
                               <div className="absolute inset-0 bg-gradient-to-br from-white/[0.02] to-transparent opacity-50 group-hover:opacity-100 transition-opacity duration-300" />
                               
                               {/* Icon frame with micro-shadow and animation */}
                               <div className={`w-12 h-12 rounded-[16px] flex items-center justify-center border transition-all duration-300 ${mode.iconBg}`}>
                                  <span className="text-2xl transition-transform duration-500 group-hover:scale-110 group-hover:rotate-6">{mode.icon}</span>
                               </div>
                               
                               {/* Descriptive details */}
                               <div className="relative z-10 space-y-1">
                                  <p className={`text-[11px] font-black text-slate-300 uppercase tracking-widest transition-colors duration-300 ${mode.textColor}`}>{mode.label}</p>
                                  <p className="text-[9px] text-slate-500 font-bold leading-normal tracking-wide uppercase">{mode.desc}</p>
</div>
                            </motion.button>
                         ))}
                      </div>
                   </div>
                )}

                {paymentMode === 'cash' && status === 'detected' && (() => {
                   const tollAmt = detectedVehicle?.vehicle?.toll_amount || 80;
                   const shortcuts = Array.from(new Set([tollAmt, 100, 200, 500].filter(val => val >= tollAmt)));
                   const receivedAmt = Number(cashDetails.received) || 0;
                   const isSufficient = receivedAmt >= tollAmt;

                   return (
                      <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="space-y-6">
                         <div className="flex items-center justify-between border-b border-white/5 pb-4">
                            <button onClick={() => { setPaymentMode(null); setCashDetails({ received: '', returned: 0 }); }} className="text-slate-500 hover:text-white flex items-center gap-2 text-[10px] font-black uppercase tracking-widest transition-colors">← Back</button>
                            <p className="text-[10px] font-black text-emerald-400 uppercase tracking-widest flex items-center gap-1.5">
                               <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse" /> Cash Module Active
                            </p>
                         </div>
                         
                         <div className="grid grid-cols-2 gap-4">
                            <div className="p-5 bg-black/40 rounded-[24px] border border-white/10 flex flex-col justify-between">
                               <p className="text-[9px] text-slate-500 font-black uppercase tracking-wider">Amount Required</p>
                               <p className="text-3xl font-black text-white italic tracking-tighter mt-1">₹{tollAmt}</p>
                            </div>
                            
                            <div className={`p-5 rounded-[24px] border transition-all duration-300 flex flex-col justify-between ${
                               isSufficient 
                               ? 'bg-emerald-500/10 border-emerald-500/30 shadow-[0_0_20px_rgba(16,185,129,0.1)]' 
                               : receivedAmt > 0 
                               ? 'bg-orange-500/10 border-orange-500/30' 
                               : 'bg-black/40 border-white/10'
                            }`}>
                               <p className="text-[9px] text-slate-500 font-black uppercase tracking-wider">Balance Return</p>
                               <p className="text-3xl font-black text-white italic tracking-tighter mt-1">₹{cashDetails.returned}</p>
                            </div>
                         </div>
                         
                         <div className="space-y-3">
                            <div className="flex justify-between items-center px-1">
                               <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest">Received Tender</p>
                               {receivedAmt > 0 && (
                                  <span className={`text-[9px] font-bold uppercase tracking-wider ${isSufficient ? 'text-emerald-400' : 'text-orange-400'}`}>
                                     {isSufficient ? 'Ready to finalize' : `Need ₹${tollAmt - receivedAmt} more`}
                                  </span>
                               )}
                            </div>
                            
                            <div className="relative">
                               <input 
                                  type="number"
                                  value={cashDetails.received}
                                  onChange={e => calculateReturn(e.target.value)}
                                  placeholder="Enter cash received..."
                                  className={`w-full bg-white/5 border p-5 rounded-[20px] font-black text-2xl outline-none transition-all placeholder:text-slate-800 ${
                                     isSufficient 
                                     ? 'border-emerald-500/40 text-emerald-400 focus:border-emerald-500' 
                                     : 'border-white/10 text-blue-400 focus:border-blue-500'
                                  }`}
                               />
                               {/* Custom light progress line */}
                               <div className="absolute bottom-0 left-0 right-0 h-1 bg-white/5 rounded-b-[20px] overflow-hidden">
                                  <div 
                                     className={`h-full transition-all duration-300 ${isSufficient ? 'bg-emerald-500' : 'bg-blue-500'}`} 
                                     style={{ width: `${Math.min(100, (receivedAmt / tollAmt) * 100)}%` }}
                                  />
                               </div>
                            </div>
                         </div>

                         {/* Tender shortcuts */}
                         <div className="space-y-2">
                            <p className="text-[9px] text-slate-500 font-black uppercase tracking-wider ml-1">Quick Select Denomination</p>
                            <div className="flex gap-2">
                               {shortcuts.map(val => (
                                  <button
                                     key={val}
                                     type="button"
                                     onClick={() => calculateReturn(val)}
                                     className={`flex-1 py-3 px-1 rounded-xl text-[10px] font-black uppercase tracking-wider border transition-all duration-200 ${
                                        receivedAmt === val 
                                        ? 'bg-emerald-500/20 border-emerald-500 text-emerald-400 shadow-[0_0_15px_rgba(16,185,129,0.2)]' 
                                        : 'bg-white/5 border-white/5 text-slate-400 hover:bg-white/10 hover:border-white/10 hover:text-white'
                                     }`}
                                  >
                                     {val === tollAmt ? 'Exact' : `₹${val}`}
                                  </button>
                               ))}
                               {receivedAmt > 0 && (
                                  <button
                                     type="button"
                                     onClick={() => setCashDetails({ received: '', returned: 0 })}
                                     className="py-3 px-3 rounded-xl text-[10px] font-black uppercase tracking-wider border bg-red-500/10 border-red-500/20 text-red-400 hover:bg-red-500/20 transition-all"
                                  >
                                     Clear
                                  </button>
                               )}
                            </div>
                         </div>

                         <motion.button 
                            whileHover={{ scale: isSufficient ? 1.02 : 1 }}
                            whileTap={{ scale: isSufficient ? 0.98 : 1 }}
                            onClick={handlePayment}
                            disabled={!isSufficient}
                            className={`w-full py-5 rounded-[20px] font-black text-[11px] uppercase tracking-[0.2em] text-white transition-all border ${
                               isSufficient 
                               ? 'bg-gradient-to-r from-emerald-600 to-teal-600 border-emerald-500 shadow-xl shadow-emerald-500/20 hover:from-emerald-500 hover:to-teal-500' 
                               : 'bg-white/5 border-white/5 text-slate-600 cursor-not-allowed'
                            }`}
                         >
                            Finalize Cash & Release Barrier
                         </motion.button>
                      </motion.div>
                   )
                })()}

                               {paymentMode === 'upi' && status === 'detected' && (
                    <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="space-y-6">
                       <div className="flex items-center justify-between border-b border-white/5 pb-4">
                          <button onClick={() => setPaymentMode(null)} className="text-slate-500 hover:text-white text-[10px] font-black uppercase tracking-widest transition-colors">← Return</button>
                          <p className="text-[10px] font-black text-cyan-400 uppercase tracking-widest flex items-center gap-1.5">
                             <span className="w-1.5 h-1.5 bg-cyan-500 rounded-full animate-ping" /> UPI Node Handshake
                          </p>
                       </div>
                       
                       <div className="flex flex-col items-center justify-center py-6 px-4 bg-white/[0.02] border border-white/5 rounded-[32px] text-center relative overflow-hidden">
                          {/* Laser Scanning QR Frame */}
                          <div className="relative p-5 bg-black/50 border border-cyan-500/20 rounded-[24px] flex items-center justify-center overflow-hidden w-40 h-40 shadow-[0_0_50px_rgba(6,182,212,0.08)] mb-6">
                             {/* High-tech QR SVG */}
                             <svg width="120" height="120" viewBox="0 0 100 100" className="text-cyan-400/80">
                                <rect x="5" y="5" width="25" height="25" fill="none" stroke="currentColor" strokeWidth="4" rx="2" />
                                <rect x="10" y="10" width="15" height="15" fill="currentColor" rx="1" />
                                
                                <rect x="70" y="5" width="25" height="25" fill="none" stroke="currentColor" strokeWidth="4" rx="2" />
                                <rect x="75" y="10" width="15" height="15" fill="currentColor" rx="1" />
                                
                                <rect x="5" y="70" width="25" height="25" fill="none" stroke="currentColor" strokeWidth="4" rx="2" />
                                <rect x="10" y="75" width="15" height="15" fill="currentColor" rx="1" />

                                <rect x="35" y="5" width="10" height="10" fill="currentColor" opacity="0.8" />
                                <rect x="50" y="15" width="15" height="10" fill="currentColor" opacity="0.6" />
                                <rect x="35" y="30" width="20" height="10" fill="currentColor" opacity="0.9" />
                                
                                <rect x="5" y="45" width="15" height="10" fill="currentColor" opacity="0.7" />
                                <rect x="25" y="45" width="10" height="20" fill="currentColor" opacity="0.8" />
                                <rect x="40" y="55" width="20" height="15" fill="currentColor" opacity="0.6" />
                                
                                <rect x="70" y="35" width="10" height="20" fill="currentColor" opacity="0.9" />
                                <rect x="85" y="40" width="10" height="10" fill="currentColor" opacity="0.8" />
                                
                                <rect x="70" y="60" width="20" height="10" fill="currentColor" opacity="0.7" />
                                <rect x="75" y="75" width="20" height="20" fill="currentColor" opacity="0.9" />
                             </svg>
                             {/* Scanning Laser Beam */}
                             <div className="absolute left-0 right-0 h-0.5 bg-cyan-400 shadow-[0_0_8px_#22d3ee] animate-qr-sweep pointer-events-none" />
                          </div>

                          {/* Technical console status log */}
                          <div className="w-full text-left space-y-1 bg-black/40 p-4 rounded-2xl border border-white/5 font-mono text-[8px] text-slate-500 mb-6 uppercase tracking-wider">
                             <div className="flex items-center gap-1.5"><span className="w-1 h-1 bg-green-500 rounded-full" /> UPI.NODE_401: PORT SECURED</div>
                             <div className="flex items-center gap-1.5"><span className="w-1 h-1 bg-cyan-500 rounded-full animate-pulse" /> BROADCASTING TOKEN ADDR...</div>
                             <div className="flex items-center gap-1.5"><span className="w-1 h-1 bg-blue-500 rounded-full animate-pulse" /> AWAITING CUSTOMER ACK</div>
                          </div>

                          <button 
                            onClick={handlePayment}
                            className="w-full py-4 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white rounded-2xl font-black text-[10px] uppercase tracking-[0.25em] shadow-xl shadow-cyan-500/10 border border-cyan-400/20 transition-all"
                          >
                             Force Manual Approval
                          </button>
                       </div>
                    </motion.div>
                 )}

                 {paymentMode === 'card' && status === 'detected' && (
                    <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="space-y-6">
                       <div className="flex items-center justify-between border-b border-white/5 pb-4">
                          <button onClick={() => setPaymentMode(null)} className="text-slate-500 hover:text-white text-[10px] font-black uppercase tracking-widest transition-colors">← Return</button>
                          <p className="text-[10px] font-black text-amber-400 uppercase tracking-widest flex items-center gap-1.5">
                             <span className="w-1.5 h-1.5 bg-amber-500 rounded-full animate-ping" /> Contactless Card Terminal
                          </p>
                       </div>
                       
                       <div className="flex flex-col items-center justify-center py-6 px-4 bg-white/[0.02] border border-white/5 rounded-[32px] text-center relative overflow-hidden">
                          {/* Card NFC Contactless Target */}
                          <div className="relative w-40 h-40 flex items-center justify-center mb-6">
                             {/* Concentric pulsing rings */}
                             <div className="absolute inset-0 rounded-full border border-amber-500/10 animate-pulse-ring" style={{ animationDelay: '0s' }} />
                             <div className="absolute inset-0 rounded-full border border-amber-500/20 animate-pulse-ring" style={{ animationDelay: '0.8s' }} />
                             
                             {/* Tap Icon Circle */}
                             <div className="relative w-24 h-24 rounded-full bg-amber-500/10 border border-amber-500/20 flex flex-col items-center justify-center shadow-[0_0_30px_rgba(245,158,11,0.12)] z-10">
                                <span className="text-4xl mb-1 animate-pulse">💳</span>
                                <span className="text-[8px] text-amber-400 font-black uppercase tracking-widest">TAP CARD</span>
                             </div>
                          </div>

                          {/* Technical console status log */}
                          <div className="w-full text-left space-y-1 bg-black/40 p-4 rounded-2xl border border-white/5 font-mono text-[8px] text-slate-500 mb-6 uppercase tracking-wider">
                             <div className="flex items-center gap-1.5"><span className="w-1 h-1 bg-green-500 rounded-full" /> NFC.ANTENNA_09: ACTIVE</div>
                             <div className="flex items-center gap-1.5"><span className="w-1 h-1 bg-amber-500 rounded-full animate-pulse" /> INDUCTOR STRENGTH: 98%</div>
                             <div className="flex items-center gap-1.5"><span className="w-1 h-1 bg-blue-500 rounded-full animate-pulse" /> WAITING FOR TAP SENSOR...</div>
                          </div>

                          <button 
                            onClick={handlePayment}
                            className="w-full py-4 bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-500 hover:to-orange-500 text-white rounded-2xl font-black text-[10px] uppercase tracking-[0.25em] shadow-xl shadow-amber-500/10 border border-amber-400/20 transition-all"
                          >
                             Force Manual Approval
                          </button>
                       </div>
                    </motion.div>
                 )}

                {paymentMode === 'fast_tag' && status === 'detected' && (
                    <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="space-y-6">
                       <div className="flex items-center justify-between border-b border-white/5 pb-4">
                          <button onClick={() => setPaymentMode(null)} className="text-slate-500 hover:text-white text-[10px] font-black uppercase tracking-widest transition-colors">← Back</button>
                          <p className="text-[10px] font-black text-purple-400 uppercase tracking-widest flex items-center gap-1.5">
                             <span className="w-1.5 h-1.5 bg-purple-500 rounded-full animate-pulse" /> Cloud Handshake Active
                          </p>
                       </div>
                       
                       <div className="flex flex-col items-center justify-center py-6 px-4 bg-white/[0.02] border border-white/5 rounded-[32px] text-center relative overflow-hidden">
                          {/* RFID Signal Wave Visualization */}
                          <div className="relative w-40 h-32 flex flex-col items-center justify-between mb-6">
                             {/* Overhead Gantry Reader */}
                             <div className="text-3xl relative z-10">📡</div>
                             
                             {/* Signal waves flowing down */}
                             <div className="flex flex-col items-center gap-1.5 opacity-60">
                                <div className="w-10 h-0.5 bg-purple-500/80 rounded animate-signal-wave" style={{ animationDelay: '0s' }} />
                                <div className="w-6 h-0.5 bg-purple-500/80 rounded animate-signal-wave" style={{ animationDelay: '0.4s' }} />
                                <div className="w-3 h-0.5 bg-purple-500/80 rounded animate-signal-wave" style={{ animationDelay: '0.8s' }} />
                             </div>
                             
                             {/* Vehicle windshield transponder tag */}
                             <div className="relative z-10 w-16 h-8 bg-purple-500/10 border border-purple-500/30 rounded-lg flex items-center justify-center shadow-[0_0_20px_rgba(139,92,246,0.1)]">
                                <span className="text-[7px] text-purple-400 font-mono tracking-widest font-bold">RFID TAG</span>
                             </div>
                          </div>

                          {/* Technical console status log */}
                          <div className="w-full text-left space-y-1 bg-black/40 p-4 rounded-2xl border border-white/5 font-mono text-[8px] text-slate-500 mb-6 uppercase tracking-wider">
                             <div className="flex items-center gap-1.5"><span className="w-1 h-1 bg-green-500 rounded-full" /> RFID.READER_01: BEACON CONNECTED</div>
                             <div className="flex items-center gap-1.5"><span className="w-1 h-1 bg-purple-500 rounded-full animate-pulse" /> TRANSIT PORT COUPLING OK</div>
                             <div className="flex items-center gap-1.5"><span className="w-1 h-1 bg-blue-500 rounded-full animate-pulse" /> DEDUCTION POOL RESOLVED</div>
                          </div>

                          <button 
                            onClick={handlePayment}
                            className="w-full py-4 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white rounded-2xl font-black text-[10px] uppercase tracking-[0.25em] shadow-xl shadow-purple-500/10 border border-purple-400/20 transition-all"
                          >
                             Confirm Auto-Deduct
                          </button>
                       </div>
                    </motion.div>
                 )}

                {status === 'processing' && (
                   <div className="py-24 flex flex-col items-center justify-center text-center">
                      <div className="w-24 h-24 border-4 border-blue-500/10 border-t-blue-500 rounded-full animate-spin mb-8" />
                      <p className="text-[10px] font-black text-blue-400 uppercase tracking-[0.5em] animate-pulse">Encoding Transaction...</p>
                   </div>
                )}

                {status === 'success' && receipt && (
                   <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="space-y-8">
                      <div className="w-24 h-24 bg-green-500/10 rounded-full flex items-center justify-center mx-auto border border-green-500/30 shadow-[0_0_30px_rgba(34,197,94,0.1)]">
                         <motion.span initial={{ scale: 0 }} animate={{ scale: 1.5 }} className="text-green-500">✓</motion.span>
                      </div>
                      <div className="text-center">
                         <p className="text-4xl font-black text-white italic tracking-tighter uppercase mb-2">Gate Released</p>
                         <p className="text-[10px] text-slate-500 font-bold uppercase tracking-[0.3em] italic">System Cleared for Vehicle Passage</p>
                      </div>

                      <div className="p-8 bg-white/5 border border-white/5 rounded-[2.5rem] space-y-5">
                         <div className="flex justify-between text-[11px] font-black uppercase">
                            <span className="text-slate-500 tracking-widest">Entry UID</span>
                            <span className="text-white font-mono">{receipt.receipt_number.split('-')[1]}</span>
                         </div>
                         <div className="flex justify-between text-[11px] font-black uppercase border-t border-white/5 pt-4">
                            <span className="text-slate-500 tracking-widest">Fee Settled</span>
                            <span className="text-green-400">{formatCurrency(receipt.amount)}</span>
                         </div>
                         <button 
                           onClick={() => window.open(`/api/receipts/${receipt.transaction_id}/pdf`)} 
                           className="w-full py-4 bg-white/5 hover:bg-white/10 rounded-2xl text-[10px] font-black uppercase tracking-[0.3em] border border-white/10 text-slate-300 transition-all mt-4"
                         >
                            Print System Receipt
                         </button>
                      </div>
                   </motion.div>
                )}
              </motion.div>
            ) : (
              <motion.div 
                key="idle"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="glass-premium p-12 rounded-[48px] border border-white/5 h-full flex flex-col items-center justify-center text-center relative overflow-hidden"
              >
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-80 bg-slate-800/10 rounded-full blur-[100px]" />
                <motion.div 
                   animate={{ y: [0, -20, 0] }}
                   transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
                   className="text-[120px] mb-8 grayscale opacity-20"
                >
                   🛰️
                </motion.div>
                <h3 className="text-3xl font-black text-slate-700 uppercase tracking-tighter italic">Terminal Offline</h3>
                <p className="text-[10px] text-slate-800 font-black mt-4 uppercase tracking-[0.4em] px-10">Scan initiation required for neural uplink</p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Terminal History / Live Activity */}
      <div className="mt-12 glass-premium p-8 rounded-[40px] border border-white/5 shadow-2xl">
         <div className="flex justify-between items-center mb-8 px-4">
            <div>
               <p className="text-[11px] font-black text-slate-400 uppercase tracking-[0.3em] italic">Lane Signal Stream</p>
               <p className="text-[9px] text-slate-600 font-bold uppercase mt-1">Recent processed transactions for Lane 0{selectedLane}</p>
            </div>
            <div className="flex items-center gap-2 px-4 py-2 bg-blue-500/10 border border-blue-500/20 rounded-full">
               <span className="w-1.5 h-1.5 bg-blue-500 rounded-full animate-ping" />
               <span className="text-[10px] text-blue-400 font-black uppercase tracking-widest">Active Link</span>
            </div>
         </div>
         <div className="overflow-x-auto">
            <table className="w-full text-left">
               <thead className="bg-white/5 text-[10px] font-black uppercase text-slate-500 tracking-[0.3em]">
                  <tr>
                     <th className="px-8 py-5">Vehicle Node</th>
                     <th className="px-8 py-5">Uplink</th>
                     <th className="px-8 py-5">Credits</th>
                     <th className="px-8 py-5">Integrity</th>
                     <th className="px-8 py-5 text-right">Reference</th>
                  </tr>
               </thead>
               <tbody className="divide-y divide-white/5">
                  {recentTransactions.length > 0 ? recentTransactions.map(txn => (
                    <tr key={txn.id} className="text-xs group hover:bg-white/5 transition-colors">
                      <td className="px-8 py-5">
                         <div className="flex items-center gap-3">
                            <span className="text-lg">🚗</span>
                            <div>
                               <p className="font-mono font-black text-white tracking-widest">{txn.vehicle_number}</p>
                               <p className="text-[9px] text-slate-500 font-bold uppercase">{txn.vehicle_type}</p>
                            </div>
                         </div>
                      </td>
                      <td className="px-8 py-5">
                         <span className={`px-3 py-1 rounded-lg text-[9px] font-black uppercase tracking-widest ${
                           txn.payment_method === 'fast_tag' ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20' : 'bg-orange-500/10 text-orange-400 border border-orange-500/20'
                         }`}>
                           {txn.payment_method.replace('_', ' ')}
                         </span>
                      </td>
                      <td className="px-8 py-5 font-black text-sm italic">{formatCurrency(txn.amount)}</td>
                      <td className="px-8 py-5">
                         <div className="flex items-center gap-2">
                            <span className="w-1.5 h-1.5 bg-green-500 rounded-full" />
                            <span className="text-[10px] text-green-500 font-black uppercase tracking-widest">Verified</span>
                         </div>
                      </td>
                      <td className="px-8 py-5 text-right font-mono text-[10px] text-slate-500 group-hover:text-slate-300 transition-colors">
                         {txn.id.toString().padStart(8, '0')}
                      </td>
                    </tr>
                  )) : (
                    <tr>
                      <td colSpan="5" className="px-8 py-20 text-center text-slate-600 font-black uppercase tracking-widest text-[10px]">No recent uplink data found</td>
                    </tr>
                  )}
               </tbody>
            </table>
         </div>
      </div>
    </motion.div>
  )
}
