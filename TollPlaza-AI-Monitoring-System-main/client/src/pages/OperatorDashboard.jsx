import { useState, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import api from '../api/axios'
import { toast } from 'react-hot-toast'
import { useAuth } from '../contexts/AuthContext'
import { useLiveSystem } from '../contexts/LiveSystemContext'

export default function OperatorDashboard() {
  const { user } = useAuth()
  const { systemSettings, formatCurrency } = useLiveSystem()
  const [cameras, setCameras] = useState([])
  const [lanes, setLanes] = useState([])
  const [selectedCamera, setSelectedCamera] = useState('')
  const [selectedLane, setSelectedLane] = useState('1')
  
  // Terminal status
  const [status, setStatus] = useState('idle') // idle, scanning, detected, processing, success, error
  const [detectedVehicle, setDetectedVehicle] = useState(null)
  const [paymentMode, setPaymentMode] = useState(null)
  const [cashDetails, setCashDetails] = useState({ received: '', returned: 0 })
  const [isBarrierOpen, setIsBarrierOpen] = useState(false)
  const [receipt, setReceipt] = useState(null)

  // Shift & Today's Stats
  const [recentTransactions, setRecentTransactions] = useState([])
  const [shiftTotal, setShiftTotal] = useState(0)
  const [todayTransactions, setTodayTransactions] = useState([])

  // Manual Vehicle Entry State
  const [manualEntry, setManualEntry] = useState(false)
  const [manualVehicleNumber, setManualVehicleNumber] = useState('')
  const [manualVehicleType, setManualVehicleType] = useState('car')
  const [ownerName, setOwnerName] = useState('Manual Guest')

  const fetchTerminalData = useCallback(async () => {
    try {
      const [camRes, laneRes, transRes] = await Promise.all([
        api.get('/cameras'),
        api.get('/toll-lanes'),
        api.get('/transactions')
      ])
      
      setCameras(camRes.data)
      setLanes(laneRes.data)
      
      if (camRes.data.length > 0 && !selectedCamera) {
        setSelectedCamera(camRes.data[0].camera_id)
      }

      // Filter only today's transactions
      const today = new Date().toDateString()
      const filteredToday = transRes.data.filter(t => new Date(t.transaction_time).toDateString() === today)
      setTodayTransactions(filteredToday)
      setRecentTransactions(filteredToday.slice(0, 10))
    } catch (err) {
      console.error('Failed to load operator terminal data', err)
    }
  }, [selectedCamera])

  useEffect(() => {
    fetchTerminalData()
    const interval = setInterval(fetchTerminalData, 10000)
    return () => clearInterval(interval)
  }, [fetchTerminalData])

  // Get dynamic toll fee base rules
  const getBaseFee = (type) => {
    switch (type) {
      case 'bike': return 30
      case 'car': return 80
      case 'truck': return 180
      case 'bus': return 150
      case 'emergency': return 0
      default: return 50
    }
  }

  const handleScan = async () => {
    if (systemSettings?.rfid_enabled === 'false') {
      toast.error('Administrative Blockade: RFID ANPR scanning is currently disabled.');
      return;
    }
    setManualEntry(false)
    setStatus('scanning')
    setDetectedVehicle(null)
    setPaymentMode(null)
    setReceipt(null)
    setIsBarrierOpen(false)

    try {
      const res = await api.post('/anpr/detect', { camera_id: selectedCamera })
      await new Promise(r => setTimeout(r, 1200))
      
      if (res.data.match_status === 'blacklisted') {
        setDetectedVehicle(res.data)
        setStatus('error')
        toast.error('🚨 VEHICLE BLACKLISTED! POLICE ALERT DISPATCHED!')
      } else {
        setDetectedVehicle(res.data)
        setStatus('detected')
        toast.success('Vehicle plate detected!')
      }
    } catch (err) {
      setStatus('idle')
      toast.error('Plate detection scanner malfunction')
    }
  }

  const handleManualEntrySubmit = async (e) => {
    e.preventDefault()
    if (!manualVehicleNumber.trim()) return toast.error('Vehicle number required')

    setStatus('processing')
    try {
      // First onboard or verify vehicle manually
      const onboardPayload = {
        vehicle_number: manualVehicleNumber.toUpperCase(),
        vehicle_type: manualVehicleType,
        owner_name: ownerName || 'Manual Guest',
        is_emergency: manualVehicleType === 'emergency'
      }
      
      // Post vehicle details to onboard/verify
      const vRes = await api.post('/vehicles', onboardPayload)
      const vehicle = vRes.data

      setDetectedVehicle({
        detected_plate: manualVehicleNumber.toUpperCase(),
        confidence: 100,
        match_status: 'matched',
        vehicle: {
          id: vehicle.id,
          vehicle_number: vehicle.vehicle_number,
          vehicle_type: vehicle.vehicle_type,
          owner_name: vehicle.owner_name,
          toll_amount: getBaseFee(vehicle.vehicle_type),
          is_emergency: vehicle.is_emergency
        }
      })
      
      setStatus('detected')
      setManualEntry(false)
      toast.success('Vehicle registered & loaded!')
    } catch (err) {
      // If vehicle exists, fetch it directly
      try {
        const transPlate = manualVehicleNumber.toUpperCase()
        setDetectedVehicle({
          detected_plate: transPlate,
          confidence: 100,
          match_status: 'matched',
          vehicle: {
            vehicle_number: transPlate,
            vehicle_type: manualVehicleType,
            owner_name: 'Registered User',
            toll_amount: getBaseFee(manualVehicleType),
            is_emergency: manualVehicleType === 'emergency'
          }
        })
        setStatus('detected')
        setManualEntry(false)
      } catch (inner) {
        setStatus('idle')
        toast.error('Failed to create vehicle node')
      }
    }
  }

  const handlePayment = async () => {
    if (!detectedVehicle || !paymentMode) return
    
    setStatus('processing')
    try {
      const activeTollAmount = detectedVehicle.vehicle?.toll_amount || getBaseFee(detectedVehicle.vehicle?.vehicle_type || 'car')
      const payload = {
        vehicle_id: detectedVehicle.detected_plate,
        toll_lane_id: selectedLane,
        payment_method: paymentMode,
        cash_received: paymentMode === 'cash' ? cashDetails.received : 0,
        cash_returned: paymentMode === 'cash' ? cashDetails.returned : 0,
        transaction_reference: (paymentMode !== 'cash' && paymentMode !== 'fast_tag') ? `OP-${Date.now()}` : null
      }

      const res = await api.post('/transactions', payload)
      
      setStatus('success')
      setIsBarrierOpen(true)
      setReceipt(res.data)
      setShiftTotal(prev => prev + Number(activeTollAmount))
      
      toast.success('Toll transaction completed & gate unlocked!')
      fetchTerminalData()

      // Auto close barrier after 5 seconds
      setTimeout(() => setIsBarrierOpen(false), 5000)
    } catch (err) {
      setStatus('detected')
      toast.error(err.response?.data?.message || 'Payment processing failed')
    }
  }

  const calculateReturn = (received) => {
    const amount = detectedVehicle?.vehicle?.toll_amount || getBaseFee(detectedVehicle?.vehicle?.vehicle_type || 'car')
    const returned = Math.max(0, received - amount)
    setCashDetails({ received, returned })
  }

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="p-8 max-w-7xl mx-auto min-h-screen bg-[#070913] text-white">
      {/* Header */}
      <header className="mb-10 flex justify-between items-end border-b border-white/5 pb-6">
        <div>
          <h1 className="text-4xl font-black gradient-text uppercase tracking-tighter italic">👷 Operator Control Portal</h1>
          <p className="text-slate-500 text-xs font-black tracking-[0.3em] mt-1 uppercase">Active Operator: {user?.name || 'Authorized Staff'}</p>
        </div>
        <div className="flex gap-8">
           <div className="text-right">
              <p className="text-[10px] text-slate-500 font-black uppercase tracking-widest">Active Scan Node</p>
              <select 
                value={selectedCamera} 
                onChange={e => setSelectedCamera(e.target.value)}
                className="bg-transparent text-white font-mono font-bold outline-none border-b border-white/10 text-sm py-1"
              >
                {cameras.map(c => <option key={c.id} value={c.camera_id} className="bg-slate-900">[{c.camera_type.toUpperCase()}] {c.location}</option>)}
              </select>
           </div>
           <div className="text-right">
              <p className="text-[10px] text-slate-500 font-black uppercase tracking-widest">Active Gate Lane</p>
              <select 
                value={selectedLane} 
                onChange={e => setSelectedLane(e.target.value)}
                className="bg-transparent text-teal-400 font-mono font-bold outline-none border-b border-teal-500/20 text-sm py-1"
              >
                {lanes.map(l => <option key={l.id} value={l.id} className="bg-slate-900">Node 0{l.lane_number}</option>)}
              </select>
           </div>
        </div>
      </header>

      {/* Stats Cards */}
      <div className="grid grid-cols-3 gap-6 mb-10">
        <div className="glass-premium p-6 rounded-2xl relative overflow-hidden border-teal-500/10">
          <div className="absolute inset-0 bg-teal-500/5" />
          <h3 className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">Shift Total Collection</h3>
          <p className="text-3xl font-black text-teal-400 italic">{formatCurrency(shiftTotal)}</p>
          <p className="text-[9px] text-slate-600 font-bold uppercase mt-1">Accumulated during current session</p>
        </div>

        <div className="glass-premium p-6 rounded-2xl relative overflow-hidden border-indigo-500/10">
          <div className="absolute inset-0 bg-indigo-500/5" />
          <h3 className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">Today's Plaza Revenue</h3>
          <p className="text-3xl font-black text-white italic">{formatCurrency(todayTransactions.reduce((acc, t) => acc + Number(t.amount), 0))}</p>
          <p className="text-[9px] text-slate-600 font-bold uppercase mt-1">Combined total for all lanes today</p>
        </div>

        <div className="glass-premium p-6 rounded-2xl relative overflow-hidden border-purple-500/10">
          <div className="absolute inset-0 bg-purple-500/5" />
          <h3 className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">Today's Transactions</h3>
          <p className="text-3xl font-black text-indigo-400 italic">{todayTransactions.length}</p>
          <p className="text-[9px] text-slate-600 font-bold uppercase mt-1">Processed vehicle entries today</p>
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-8">
        {/* Terminal Screen / Scanning Block */}
        <div className="lg:col-span-7 space-y-6">
          <div className="lane-card-premium p-6 rounded-[32px] border border-white/5 relative overflow-hidden aspect-video shadow-2xl bg-black/40">
            <div className="absolute inset-0 cyber-grid opacity-10" />
            
            <div className="absolute inset-0 bg-slate-950/80 flex items-center justify-center">
              {status === 'idle' && !manualEntry && (
                <div className="text-center">
                  <div className="text-6xl mb-4 animate-bounce">📸</div>
                  <p className="text-slate-500 font-black text-[10px] uppercase tracking-[0.4em]">Ready for Vehicle scan or Manual override...</p>
                </div>
              )}

              {manualEntry && (
                <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="w-full max-w-sm p-6 bg-slate-900/90 rounded-2xl border border-teal-500/30 backdrop-blur-md">
                  <h3 className="text-sm font-black text-teal-400 uppercase tracking-widest mb-4">Manual Vehicle Entry</h3>
                  <form onSubmit={handleManualEntrySubmit} className="space-y-4 text-left">
                    <div>
                      <label className="block text-[8px] font-black text-slate-500 uppercase tracking-widest mb-1">Vehicle Plate Number</label>
                      <input
                        type="text"
                        required
                        value={manualVehicleNumber}
                        onChange={e => setManualVehicleNumber(e.target.value)}
                        placeholder="KA01AB1234"
                        className="w-full p-3 bg-black/50 border border-slate-800 rounded-xl text-white outline-none focus:border-teal-500 text-sm font-mono tracking-widest uppercase"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[8px] font-black text-slate-500 uppercase tracking-widest mb-1">Vehicle Type</label>
                        <select
                          value={manualVehicleType}
                          onChange={e => setManualVehicleType(e.target.value)}
                          className="w-full p-3 bg-black/50 border border-slate-800 rounded-xl text-white outline-none focus:border-teal-500 text-xs"
                        >
                          <option value="bike">Bike (₹30)</option>
                          <option value="car">Car (₹80)</option>
                          <option value="truck">Truck (₹180)</option>
                          <option value="bus">Bus (₹150)</option>
                          <option value="emergency">Emergency (₹0)</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[8px] font-black text-slate-500 uppercase tracking-widest mb-1">Owner Name</label>
                        <input
                          type="text"
                          value={ownerName}
                          onChange={e => setOwnerName(e.target.value)}
                          placeholder="Guest"
                          className="w-full p-3 bg-black/50 border border-slate-800 rounded-xl text-white outline-none focus:border-teal-500 text-xs"
                        />
                      </div>
                    </div>
                    <div className="flex gap-2 pt-2">
                      <button type="submit" className="flex-1 py-3 bg-teal-600 hover:bg-teal-500 text-white rounded-xl text-[9px] font-black uppercase tracking-widest transition-all">Onboard Entry</button>
                      <button type="button" onClick={() => setManualEntry(false)} className="px-4 py-3 bg-slate-800 text-slate-400 rounded-xl text-[9px] font-black uppercase transition-all">Cancel</button>
                    </div>
                  </form>
                </motion.div>
              )}
              
              {status === 'scanning' && (
                <div className="w-full h-full relative flex items-center justify-center">
                  <div className="absolute inset-0 scanning-line" />
                  <motion.div animate={{ opacity: [0.3, 1, 0.3] }} transition={{ repeat: Infinity }} className="text-teal-500/20 text-7xl font-black italic">SCANNING ANPR</motion.div>
                </div>
              )}

              {detectedVehicle && status === 'detected' && (
                 <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="text-center z-10">
                    <div className="glass bg-teal-500/5 px-12 py-6 rounded-3xl border border-teal-500/30 shadow-[0_0_50px_rgba(20,184,166,0.15)] backdrop-blur-md">
                       <p className="text-[10px] text-teal-400 font-black uppercase mb-2 tracking-[0.2em]">PLATE DETECTED</p>
                       <p className="text-5xl font-mono font-black text-white tracking-[0.2em]">{detectedVehicle.detected_plate}</p>
                       <div className="mt-4 flex justify-center gap-4">
                          <span className="text-[10px] bg-white/5 px-2 py-1 rounded font-bold">MATCH: {detectedVehicle.confidence}%</span>
                          <span className="text-[10px] bg-green-500/10 text-green-400 px-2 py-1 rounded font-bold uppercase">{detectedVehicle.match_status}</span>
                       </div>
                    </div>
                 </motion.div>
              )}

              {status === 'error' && (
                  <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="text-center z-10 p-6">
                     <div className="glass bg-red-500/20 px-12 py-10 rounded-[3rem] border border-red-500/50 shadow-[0_0_100px_rgba(239,68,68,0.2)] backdrop-blur-xl max-w-md">
                        <div className="text-6xl mb-4 animate-pulse">🚫</div>
                        <p className="text-xs text-red-400 font-black uppercase mb-2 tracking-[0.3em]">BLACKLIST LOCKDOWN</p>
                        <p className="text-3xl font-mono font-black text-white tracking-widest mb-4">{detectedVehicle?.detected_plate || 'BLACKLISTED'}</p>
                        <div className="p-4 bg-black/40 rounded-2xl border border-red-500/20 mb-6">
                           <p className="text-[10px] text-red-500 font-black uppercase tracking-widest">Incident logged & police notified</p>
                        </div>
                        <button 
                          onClick={() => {
                            setStatus('idle')
                            setDetectedVehicle(null)
                          }}
                          className="w-full py-4 bg-red-600 hover:bg-red-500 text-white rounded-2xl text-[10px] font-black uppercase tracking-[0.3em] transition-all"
                        >
                          Unlock Terminal
                        </button>
                     </div>
                  </motion.div>
              )}
            </div>

            <div className="absolute top-6 left-6 flex gap-3">
              <span className="px-3 py-1.5 bg-red-500/20 text-red-500 text-[9px] font-black uppercase rounded-lg border border-red-500/30 animate-pulse flex items-center gap-2">
                 <span className="w-1.5 h-1.5 bg-red-500 rounded-full" /> CAMERA ACTIVE
              </span>
              <span className="px-3 py-1.5 bg-teal-500/10 text-teal-400 text-[9px] font-black uppercase rounded-lg border border-white/5 font-mono">NODE_{selectedCamera}</span>
              {systemSettings?.rfid_enabled === 'false' && (
                <span className="px-3 py-1.5 bg-amber-500/20 text-amber-500 text-[9px] font-black uppercase rounded-lg border border-amber-500/30 animate-pulse">RFID OFFLINE</span>
              )}
            </div>

            <div className="absolute bottom-6 right-6">
               <div className="flex items-center gap-4">
                  <div className={`w-3 h-3 rounded-full ${isBarrierOpen ? 'bg-green-500 shadow-[0_0_20px_#22c55e]' : 'bg-red-500 shadow-[0_0_20px_#ef4444]'}`} />
                  <span className="text-[10px] font-black uppercase text-white tracking-widest italic">BARRIER: {isBarrierOpen ? 'OPENED' : 'CLOSED'}</span>
               </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-6">
             <motion.button 
               whileHover={{ scale: 1.02, y: -2 }}
               whileTap={{ scale: 0.98 }}
               onClick={handleScan}
               disabled={status === 'scanning' || status === 'detected' || manualEntry}
               className="py-6 bg-gradient-to-r from-teal-600 to-indigo-600 hover:from-teal-500 hover:to-indigo-500 disabled:opacity-30 rounded-2xl font-black text-[10px] uppercase tracking-widest text-white shadow-lg"
             >
                📸 ANPR Scan Plate
             </motion.button>
             <motion.button 
               whileHover={{ scale: 1.02, y: -2 }}
               whileTap={{ scale: 0.98 }}
               onClick={() => {
                 setManualEntry(true)
                 setStatus('idle')
                 setDetectedVehicle(null)
               }}
               disabled={status === 'scanning'}
               className="py-6 bg-white/5 border border-white/10 hover:border-teal-500/30 hover:bg-teal-500/5 text-teal-400 rounded-2xl font-black text-[10px] uppercase tracking-widest transition-all"
             >
                ✏️ Manual Entry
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
                 setManualEntry(false)
               }}
               className="py-6 bg-white/5 hover:bg-white/10 rounded-2xl font-black text-[10px] uppercase tracking-widest text-slate-400"
             >
                🔄 Reset Terminal
             </motion.button>
          </div>
        </div>

        {/* Payment & Control Panel */}
        <div className="lg:col-span-5">
          <AnimatePresence mode="wait">
            {status === 'detected' || status === 'processing' || status === 'success' ? (
              <motion.div 
                key="payment"
                initial={{ x: 30, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                exit={{ x: -30, opacity: 0 }}
                className="glass-premium p-10 rounded-[48px] border border-white/5 space-y-8 relative overflow-hidden"
              >
                <div className="absolute -top-24 -right-24 w-48 h-48 bg-teal-500/10 rounded-full blur-3xl" />
                
                <div className="relative space-y-2">
                  <p className="text-[10px] font-black text-teal-400 uppercase tracking-widest italic">VEHICLE TARIFF INFORMATION</p>
                  <div className="flex justify-between items-end">
                     <h3 className="text-4xl font-black text-white italic tracking-tighter uppercase">{detectedVehicle?.vehicle?.vehicle_type || 'Car'}</h3>
                     <div className="text-right">
                        <p className="text-[9px] font-black text-teal-400 uppercase tracking-widest mb-1">Calculated Toll Fee</p>
                        <span className="text-3xl font-black text-teal-400 italic">{formatCurrency(detectedVehicle?.vehicle?.toll_amount || getBaseFee(detectedVehicle?.vehicle?.vehicle_type || 'car'))}</span>
                     </div>
                  </div>
                  <p className="text-xs text-slate-500 font-bold uppercase tracking-widest">Plate Number: {detectedVehicle?.detected_plate}</p>
                </div>

                {!paymentMode && status === 'detected' && (
                   <div className="space-y-6">
                      <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest italic">Select Settlement Protocol</p>
                      <div className="grid grid-cols-2 gap-4">
                         {[
                           { id: 'cash', label: 'Manual Cash', icon: '💵', desc: 'Assist with physical currency', enabled: systemSettings?.payment_cash_enabled !== 'false' },
                           { id: 'fast_tag', label: 'FastTag', icon: '🚀', desc: 'Deduct from RFID tag', enabled: systemSettings?.payment_wallet_enabled !== 'false' },
                           { id: 'upi', label: 'UPI QR', icon: '📱', desc: 'Show mobile scan QR code', enabled: systemSettings?.payment_upi_enabled !== 'false' },
                           { id: 'card', label: 'Card Payment', icon: '💳', desc: 'Tap/Swipe POS terminal', enabled: systemSettings?.payment_card_enabled !== 'false' }
                         ].filter(mode => mode.enabled).map(mode => (
                            <button 
                              key={mode.id}
                              onClick={() => setPaymentMode(mode.id)}
                              className="p-5 glass border border-white/5 rounded-2xl text-left group hover:border-teal-500/30 transition-all flex flex-col justify-between h-[120px]"
                            >
                               <div className="w-10 h-10 rounded-xl bg-teal-500/5 border border-teal-500/20 flex items-center justify-center text-xl transition-all group-hover:scale-110">
                                  {mode.icon}
                               </div>
                               <div>
                                  <p className="text-[10px] font-black text-slate-300 uppercase tracking-widest group-hover:text-teal-400">{mode.label}</p>
                                  <p className="text-[8px] text-slate-500 font-bold leading-normal uppercase">{mode.desc}</p>
                               </div>
                            </button>
                         ))}
                      </div>
                   </div>
                )}

                {paymentMode === 'cash' && status === 'detected' && (() => {
                   const tollAmt = detectedVehicle?.vehicle?.toll_amount || getBaseFee(detectedVehicle?.vehicle?.vehicle_type || 'car')
                   const receivedAmt = Number(cashDetails.received) || 0
                   const isSufficient = receivedAmt >= tollAmt

                   return (
                      <div className="space-y-6">
                         <div className="flex items-center justify-between border-b border-white/5 pb-4">
                            <button onClick={() => { setPaymentMode(null); setCashDetails({ received: '', returned: 0 }); }} className="text-slate-500 hover:text-white text-[10px] font-black uppercase tracking-widest">← Back</button>
                            <p className="text-[10px] font-black text-green-400 uppercase tracking-widest">Cash Register Mode</p>
                         </div>
                         
                         <div className="grid grid-cols-2 gap-4">
                            <div className="p-4 bg-black/40 rounded-xl border border-white/5">
                               <p className="text-[8px] text-slate-500 font-black uppercase">Toll Fee Due</p>
                               <p className="text-2xl font-black text-white italic">{formatCurrency(tollAmt)}</p>
                            </div>
                            <div className="p-4 bg-black/40 rounded-xl border border-white/5">
                               <p className="text-[8px] text-slate-500 font-black uppercase">Change to Return</p>
                               <p className="text-2xl font-black text-teal-400 italic">{formatCurrency(cashDetails.returned)}</p>
                            </div>
                         </div>
                         
                         <div className="space-y-2">
                            <label className="block text-[10px] text-slate-400 font-black uppercase tracking-widest">Enter Cash Tendered</label>
                            <input 
                               type="number"
                               value={cashDetails.received}
                               onChange={e => calculateReturn(e.target.value)}
                               placeholder="e.g. 100"
                               className="w-full bg-white/5 border border-white/10 p-4 rounded-xl font-black text-xl outline-none text-teal-400 focus:border-teal-500"
                            />
                         </div>

                         <button 
                            onClick={handlePayment}
                            disabled={!isSufficient}
                            className={`w-full py-4 rounded-xl font-black text-[10px] uppercase tracking-widest text-white transition-all ${
                               isSufficient 
                               ? 'bg-teal-600 hover:bg-teal-500 shadow-lg' 
                               : 'bg-white/5 text-slate-600 cursor-not-allowed'
                            }`}
                         >
                            Finalize Transaction & Release Gate
                         </button>
                      </div>
                   )
                })()}

                {paymentMode && paymentMode !== 'cash' && status === 'detected' && (
                  <div className="space-y-6 text-center">
                    <div className="flex items-center justify-between border-b border-white/5 pb-4">
                       <button onClick={() => setPaymentMode(null)} className="text-slate-500 hover:text-white text-[10px] font-black uppercase tracking-widest">← Back</button>
                       <p className="text-[10px] font-black text-indigo-400 uppercase tracking-widest">Electronic Settlement</p>
                    </div>

                    <div className="py-6 flex flex-col items-center">
                      <div className="text-5xl animate-bounce mb-4">
                        {paymentMode === 'upi' ? '📱' : paymentMode === 'fast_tag' ? '🚀' : '💳'}
                      </div>
                      <p className="text-sm font-bold text-white uppercase tracking-widest">Awaiting sensor/QR confirmation...</p>
                      <p className="text-[9px] text-slate-500 uppercase mt-1">Simulating fast interface uplink</p>
                    </div>

                    <button 
                       onClick={handlePayment}
                       className="w-full py-4 bg-teal-600 hover:bg-teal-500 text-white rounded-xl font-black text-[10px] uppercase tracking-widest"
                    >
                       Confirm Settlement (Simulate Pass)
                    </button>
                  </div>
                )}

                {status === 'processing' && (
                   <div className="py-20 flex flex-col items-center justify-center text-center">
                      <div className="w-16 h-16 border-4 border-teal-500/10 border-t-teal-500 rounded-full animate-spin mb-6" />
                      <p className="text-[10px] font-black text-teal-400 uppercase tracking-[0.3em] animate-pulse">Recording Transaction Node...</p>
                   </div>
                )}

                {status === 'success' && receipt && (
                   <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="space-y-6 text-center">
                      <div className="w-20 h-20 bg-green-500/10 rounded-full flex items-center justify-center mx-auto border border-green-500/30">
                         <span className="text-green-500 text-3xl font-bold">✓</span>
                      </div>
                      <div>
                         <p className="text-2xl font-black text-white italic tracking-tighter uppercase mb-1">Pass Granted</p>
                         <p className="text-[9px] text-slate-500 font-bold uppercase tracking-widest">Toll plaza gate barrier unlocked</p>
                      </div>

                      <div className="p-6 bg-white/5 border border-white/5 rounded-2xl text-left space-y-3">
                         <div className="flex justify-between text-[10px] font-black uppercase">
                            <span className="text-slate-500">Receipt ID</span>
                            <span className="text-white font-mono">{receipt.receipt_number.split('-')[1]}</span>
                         </div>
                         <div className="flex justify-between text-[10px] font-black uppercase border-t border-white/5 pt-3">
                            <span className="text-slate-500">Collected Fee</span>
                            <span className="text-teal-400">{formatCurrency(receipt.amount)}</span>
                         </div>
                         <button 
                           onClick={() => window.open(`/api/receipts/${receipt.transaction_id}/pdf`)} 
                           className="w-full py-3 bg-white/5 hover:bg-white/10 rounded-xl text-[9px] font-black uppercase tracking-widest border border-white/10 text-slate-300 transition-all mt-2"
                         >
                            🖨️ Print Receipt Receipt
                         </button>
                      </div>
                   </motion.div>
                )}
              </motion.div>
            ) : (
              <div className="glass-premium p-10 rounded-[48px] border border-white/5 h-full flex flex-col items-center justify-center text-center py-20 relative">
                <div className="text-7xl opacity-20 mb-6 animate-pulse">🛰️</div>
                <h3 className="text-2xl font-black text-slate-700 uppercase italic tracking-tighter">Terminal Awaiting</h3>
                <p className="text-[9px] text-slate-500 font-black mt-2 uppercase tracking-wider">Trigger plate scan or use manual override to calculate toll fee</p>
              </div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Operator Live Shift Stream */}
      <div className="mt-12 glass-premium p-8 rounded-[40px] border border-white/5">
         <div className="flex justify-between items-center mb-6">
            <div>
               <p className="text-[11px] font-black text-slate-400 uppercase tracking-widest italic">Shift Transactions History</p>
               <p className="text-[9px] text-slate-600 font-bold uppercase mt-1">Listing only processed transactions for today's shift</p>
            </div>
            <span className="px-3 py-1 bg-teal-500/10 text-teal-400 text-[9px] font-black uppercase rounded-full">Today's Shift</span>
         </div>
         
         <div className="overflow-x-auto">
            <table className="w-full text-left">
               <thead className="bg-white/5 text-[9px] font-black uppercase text-slate-500 tracking-wider">
                  <tr>
                     <th className="p-4">Vehicle Number</th>
                     <th className="p-4">Vehicle Type</th>
                     <th className="p-4">Lane Number</th>
                     <th className="p-4">Payment Method</th>
                     <th className="p-4">Amount</th>
                     <th className="p-4 text-right">Time</th>
                  </tr>
               </thead>
               <tbody className="divide-y divide-white/5">
                  {recentTransactions.map(txn => (
                    <tr key={txn.id} className="text-xs hover:bg-white/5 transition-colors">
                      <td className="p-4 font-mono font-bold tracking-widest text-white">{txn.vehicle_number}</td>
                      <td className="p-4 text-slate-400 uppercase font-black text-[10px]">{txn.vehicle_type}</td>
                      <td className="p-4 text-slate-400">Lane {txn.lane_number}</td>
                      <td className="p-4 text-slate-400 uppercase">{txn.payment_method}</td>
                      <td className="p-4 text-teal-400 font-black">{formatCurrency(txn.amount)}</td>
                      <td className="p-4 text-right text-slate-600 font-mono">{new Date(txn.transaction_time).toLocaleTimeString()}</td>
                    </tr>
                  ))}
                  {recentTransactions.length === 0 && (
                    <tr>
                      <td colSpan="6" className="text-center p-8 text-slate-600 font-bold uppercase text-xs">No transactions registered in today's shift yet.</td>
                    </tr>
                  )}
               </tbody>
            </table>
         </div>
      </div>
    </motion.div>
  )
}
