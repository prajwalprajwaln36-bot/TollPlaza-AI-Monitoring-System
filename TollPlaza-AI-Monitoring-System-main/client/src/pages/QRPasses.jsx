import { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { QRCodeCanvas } from 'qrcode.react'
import { Html5Qrcode, Html5QrcodeSupportedFormats } from 'html5-qrcode'
import api from '../api/axios'
import { toast } from 'react-hot-toast'

export default function QRPasses() {
  const [vehicleNumber, setVehicleNumber] = useState('')
  const [vehicleType, setVehicleType] = useState('Car')
  const [amount, setAmount] = useState('60')
  const [qrData, setQrData] = useState(null)
  const [isScanning, setIsScanning] = useState(false)
  const [scannedResult, setScannedResult] = useState(null)
  const [scanError, setScanError] = useState(null)
  const [barrierOpen, setBarrierOpen] = useState(false)
  const [transactionDetails, setTransactionDetails] = useState(null)
  const [registeredVehicles, setRegisteredVehicles] = useState([])
  const [vehicleSearch, setVehicleSearch] = useState('')
  const [lowBalanceData, setLowBalanceData] = useState(null)
  const [rechargeAmount, setRechargeAmount] = useState('500')
  const [isRecharging, setIsRecharging] = useState(false)
  const [showReceipt, setShowReceipt] = useState(false)
  const [isBlacklisted, setIsBlacklisted] = useState(false)
  const html5QrCodeRef = useRef(null)

  useEffect(() => {
    fetchRegisteredFleet()
    return () => {
      stopCamera()
    }
  }, [])

  const fetchRegisteredFleet = async () => {
    try {
      const res = await api.get('/vehicles')
      setRegisteredVehicles(res.data)
    } catch (err) {}
  }

  const generatePass = async () => {
    if (!vehicleNumber.trim()) {
      toast.error('Enter vehicle number')
      return
    }
    
    const plate = vehicleNumber.toUpperCase()
    
    try {
      // Auto-register vehicle so the scan doesn't fail later
      await api.post('/vehicles', {
        vehicle_number: plate,
        vehicle_type: vehicleType.toLowerCase(),
        owner_name: 'QR Pass Holder',
        phone_number: '9999999999',
        address: 'Digital Issued',
        initial_balance: 500
      })
    } catch (e) {
      // Likely already exists, which is fine
    }
    
    // Create compact data for easier scanning (less dots = better laptop focus)
    const compactData = `V:${plate}|ID:${Math.random().toString(36).substr(2, 4).toUpperCase()}`
    
    setQrData(compactData)
    toast.success('Pass Ready! (Optimized for Laptop Camera)')
  }

  const handleScanSuccess = async (text) => {
    try {
      // 1. Intelligent extraction for both compact and verbose formats
      const plateMatch = text.match(/V:\s*([\w-]+)/i) || text.match(/VEHICLE:\s*([\w-]+)/i)
      const idMatch = text.match(/ID:\s*([\w-]+)/i)
      
      const vehiclePlate = plateMatch ? plateMatch[1].trim() : null
      const vehicleId = idMatch ? idMatch[1] : null

      if (!vehiclePlate && !vehicleId) {
        // Fallback to raw text
        if (text.length > 4 && text.length < 15) {
           // Assume it's just the plate
        } else {
           throw new Error('Unrecognized QR Format')
        }
      }

      toast.loading('Verifying Plate: ' + (vehiclePlate || text), { id: 'scan-process' })

      const res = await api.post('/transactions', {
        vehicle_id: vehiclePlate || vehicleId || text.trim(),
        toll_lane_id: 1,
        payment_method: 'qr_code'
      })

      toast.success('Access Granted! Barrier Opening...', { id: 'scan-process' })
      setScannedResult(res.data)
      setTransactionDetails(res.data)
      setBarrierOpen(true)
      
      // Auto-close barrier after 5 seconds
      setTimeout(() => setBarrierOpen(false), 5000)
      
      stopCamera()
    } catch (err) {
      console.error('SCAN_PROCESS_ERROR:', err)
      const errorMsg = err.response?.data?.message || err.message || 'Unknown Scanner Error'
      const status = err.response?.status || 'LOCAL_ERR'
      
      if (status === 403) {
        setIsBlacklisted(true)
        toast.error('SECURITY ALERT: BLACKLISTED VEHICLE', { id: 'scan-process' })
        stopCamera()
        return
      }

      if (status === 402) {
        // Special handling for Insufficient Balance
        setLowBalanceData({
          vehicle_id: vehiclePlate || text.trim(),
          balance: err.response.data.balance,
          required: err.response.data.required
        })
        toast.dismiss('scan-process')
        return // Don't show regular error toast
      }

      setScanError(`[${status}] ${errorMsg}`)
      toast.error(`ERROR ${status}: ${errorMsg}`, { 
        id: 'scan-process',
        duration: 5000 
      })
    }
  }

  const handleInstantRecharge = async () => {
    if (!lowBalanceData) return
    setIsRecharging(true)
    try {
      toast.loading('Processing Futuristic Recharge...', { id: 'recharge-process' })
      await api.post('/wallet/recharge', {
        vehicle_id: lowBalanceData.vehicle_id,
        amount: parseFloat(rechargeAmount),
        payment_method: 'instant_gateway'
      })
      
      toast.success('Credits Restored! Auto-Retrying Transaction...', { id: 'recharge-process' })
      
      // Auto-retry the scan process
      const plate = lowBalanceData.vehicle_id
      setLowBalanceData(null)
      
      // Small delay for animation
      setTimeout(() => {
        handleScanSuccess(plate)
      }, 1000)
      
    } catch (err) {
      toast.error('Recharge failed. Please try manually.', { id: 'recharge-process' })
    } finally {
      setIsRecharging(false)
    }
  }

  const handleFileScan = async (e) => {
    const file = e.target.files[0]
    if (!file) return
    
    const qrScanner = new Html5Qrcode("reader")
    try {
      toast.loading('Analyzing Image...', { id: 'file-scan' })
      const result = await qrScanner.scanFile(file, true)
      handleScanSuccess(result)
      toast.dismiss('file-scan')
    } catch (err) {
      toast.error('No QR code detected in image', { id: 'file-scan' })
    }
  }

  const startCamera = async () => {
    setScanError(null)
    setScannedResult(null)
    setBarrierOpen(false)
    setIsScanning(true)

    try {
      const qrScanner = new Html5Qrcode("reader")
      html5QrCodeRef.current = qrScanner
      
      const config = { 
        fps: 30, 
        qrbox: (vw, vh) => {
          const size = Math.min(vw, vh) * 0.85 // Larger box for easier alignment
          return { width: size, height: size }
        },
        aspectRatio: 1.0,
        experimentalFeatures: {
          useBarCodeDetectorIfSupported: true
        },
        // Optimizing for digital screens (phone snapshots)
        formatsToSupport: [ Html5QrcodeSupportedFormats.QR_CODE ]
      }
      
      await qrScanner.start(
        { facingMode: "user" },
        config,
        handleScanSuccess,
        (err) => { }
      )
    } catch (err) {
      console.error(err)
      setIsScanning(false)
      setScanError('Camera not found or access denied. Try the upload option.')
    }
  }

  const stopCamera = async () => {
    if (html5QrCodeRef.current && html5QrCodeRef.current.isScanning) {
      try {
        await html5QrCodeRef.current.stop()
      } catch (e) {}
    }
    setIsScanning(false)
  }

  return (
    <div className="p-8 max-w-6xl mx-auto space-y-8 text-white">
      <header>
        <h1 className="text-4xl font-black italic tracking-tighter text-blue-500 uppercase">QR Digital Portal</h1>
        <p className="text-slate-500 font-bold text-xs">V2.0 - REBUILT CORE ENGINE</p>
      </header>

      <div className="grid lg:grid-cols-2 gap-8">
        {/* Pass Creator */}
        <section className="glass-premium p-8 rounded-3xl border border-white/5 space-y-6">
          <h2 className="text-xl font-bold flex items-center gap-2">
            <span className="p-2 bg-blue-500/20 rounded-lg text-blue-400">📝</span> 
            Create Digital Pass
          </h2>
          
          <div className="space-y-4">
            <div className="group">
              <label className="text-[10px] font-bold text-slate-500 uppercase ml-1">Vehicle Plate</label>
              <input 
                type="text" 
                value={vehicleNumber}
                onChange={e => setVehicleNumber(e.target.value)}
                placeholder="ENTER PLATE NO."
                className="w-full bg-black/40 border border-white/10 p-4 rounded-xl focus:border-blue-500 transition-all font-mono text-lg"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase ml-1">Vehicle Type</label>
                <select 
                  value={vehicleType}
                  onChange={e => setVehicleType(e.target.value)}
                  className="w-full bg-black/40 border border-white/10 p-4 rounded-xl focus:border-blue-500 transition-all text-sm"
                >
                  <option value="Car">Car</option>
                  <option value="Truck">Truck</option>
                  <option value="Bus">Bus</option>
                  <option value="Bike">Bike</option>
                </select>
              </div>
              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase ml-1">Amount (₹)</label>
                <input 
                  type="number" 
                  value={amount}
                  onChange={e => setAmount(e.target.value)}
                  className="w-full bg-black/40 border border-white/10 p-4 rounded-xl focus:border-blue-500 transition-all text-sm"
                />
              </div>
            </div>

            <button 
              onClick={generatePass}
              className="w-full py-4 bg-blue-600 hover:bg-blue-500 rounded-xl font-black text-sm uppercase tracking-widest shadow-xl shadow-blue-500/20 transition-all active:scale-95"
            >
              Generate Digital Key
            </button>
          </div>

          <AnimatePresence>
            {qrData && (
              <motion.div 
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="p-6 bg-white rounded-2xl flex flex-col items-center gap-4 mx-auto w-fit mt-6"
              >
                <QRCodeCanvas value={qrData} size={180} level="L" />
                <div className="text-black text-center font-mono font-bold border-t border-black/10 pt-4 w-full">
                  {vehicleNumber.toUpperCase()}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </section>

        {/* Intelligence Scanner */}
        <section className="glass-premium p-8 rounded-3xl border border-white/5 space-y-6 relative overflow-hidden">
          <h2 className="text-xl font-bold flex items-center gap-2">
            <span className="p-2 bg-purple-500/20 rounded-lg text-purple-400">👁️</span> 
            AI Vision Scanner
          </h2>

          <div className="relative">
            {/* The Scanner Container - ALWAYS present but toggled */}
            <div 
              id="reader" 
              className={`w-full aspect-square rounded-2xl overflow-hidden bg-black/60 border border-white/10 ${!isScanning ? 'hidden' : 'block'}`}
            ></div>

            {!isScanning && !scannedResult && (
              <div className="aspect-square flex flex-col items-center justify-center bg-black/40 rounded-2xl border border-dashed border-white/10 space-y-4">
                <div className="text-6xl opacity-20">📷</div>
                <div className="text-center">
                  <p className="text-sm font-bold text-slate-400">System Standing By</p>
                  <p className="text-[10px] text-slate-600">Awaiting Hardware Activation</p>
                </div>
                
                <div className="flex flex-col gap-2 w-full max-w-xs px-8">
                  <button 
                    onClick={startCamera}
                    className="w-full py-4 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl font-black text-xs uppercase transition-all"
                  >
                    🚀 Ignite Camera
                  </button>
                  <label className="w-full py-3 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl font-bold text-[10px] uppercase text-center cursor-pointer transition-all">
                    📁 Import Image
                    <input type="file" accept="image/*" className="hidden" onChange={handleFileScan} />
                  </label>
                </div>
              </div>
            )}

            {isScanning && (
              <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
                 <div className="w-3/4 h-3/4 border-2 border-blue-500/50 rounded-3xl animate-pulse">
                    <div className="w-full h-0.5 bg-blue-400/50 absolute top-1/2 left-0 shadow-[0_0_15px_blue] animate-bounce" />
                 </div>
              </div>
            )}

            {/* Barrier Gate Simulation */}
            <div className="mt-8 relative h-16 bg-slate-900/50 rounded-xl border border-white/5 overflow-hidden">
               <div className="absolute inset-0 flex items-center justify-center text-[10px] font-black text-slate-700 uppercase tracking-widest">
                  Automatic Barrier System
               </div>
               <motion.div 
                 animate={{ 
                    rotate: barrierOpen ? -90 : 0,
                    originX: 0,
                    originY: "50%"
                 }}
                 className="absolute left-0 top-1/2 w-full h-2 bg-gradient-to-r from-red-600 to-orange-500 rounded-full z-10 shadow-[0_0_15px_rgba(239,68,68,0.5)]"
               />
               <div className="absolute left-0 top-1/2 -translate-y-1/2 w-4 h-4 bg-slate-700 rounded-full z-20 border-2 border-slate-600" />
            </div>

            {isScanning && (
               <button 
                onClick={stopCamera}
                className="mt-4 w-full py-2 bg-red-500/10 text-red-500 rounded-lg font-bold text-[10px] uppercase border border-red-500/20"
              >
                Abort Scanning
              </button>
            )}

            <AnimatePresence>
              {isBlacklisted && (
                <motion.div 
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className="absolute inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md rounded-2xl"
                >
                  <div className="text-center space-y-6">
                    <div className="text-7xl animate-pulse">🚫</div>
                    <h3 className="text-3xl font-black text-red-500 italic uppercase">ACCESS DENIED</h3>
                    <p className="text-sm text-white font-bold bg-red-500/20 p-4 rounded-xl border border-red-500/30">
                      BLACKLISTED VEHICLE DETECTED.<br/>SECURITY DISPATCHED.
                    </p>
                    <button 
                      onClick={() => setIsBlacklisted(false)}
                      className="w-full py-4 bg-red-600 text-white rounded-xl font-black text-xs uppercase"
                    >
                      Dismiss Alert
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {scanError && (
              <div className="mt-4 p-4 bg-red-500/10 border border-red-500/20 rounded-xl flex items-start gap-3">
                 <span className="text-lg">⚠️</span>
                 <div>
                    <p className="text-xs font-bold text-red-400 uppercase">Hardware Error</p>
                    <p className="text-[10px] text-red-300 opacity-60 leading-tight">{scanError}</p>
                 </div>
              </div>
            )}

            <AnimatePresence>
              {transactionDetails && (
                <motion.div 
                  initial={{ y: 20, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  className="mt-6 p-6 bg-green-500/10 border border-green-500/30 rounded-2xl space-y-4"
                >
                  <div className="flex justify-between items-center border-b border-white/5 pb-4">
                    <span className="text-xs font-bold text-green-400 uppercase">Transaction Confirmed</span>
                    <button onClick={() => setTransactionDetails(null)} className="text-slate-500 text-xs">Clear</button>
                  </div>
                  <div className="grid grid-cols-2 gap-6">
                    <div>
                      <p className="text-[9px] text-slate-500 uppercase font-black">Ref No.</p>
                      <p className="text-sm font-mono font-bold text-white">{transactionDetails.receipt_number}</p>
                    </div>
                    <div>
                      <p className="text-[9px] text-slate-500 uppercase font-black">Deducted</p>
                      <p className="text-lg font-black text-green-400">₹{transactionDetails.amount}</p>
                    </div>
                  </div>
                  <div className="bg-green-500/20 py-2 px-4 rounded-lg text-center">
                     <p className="text-[10px] font-black text-green-400 animate-pulse">GATE UNLOCKED - PROCEED WITH CAUTION</p>
                  </div>
                  <button 
                    onClick={() => setShowReceipt(true)}
                    className="w-full py-3 bg-white/10 hover:bg-white/20 rounded-xl font-bold text-xs uppercase transition-all flex items-center justify-center gap-2"
                  >
                    📄 View Official Receipt
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </section>
      </div>

      {/* Registered Fleet List */}
      <section className="glass-premium p-8 rounded-[40px] border border-white/5 mt-12">
        <div className="flex justify-between items-center mb-8">
           <div>
              <h2 className="text-2xl font-black uppercase tracking-tighter">System Registered Fleet</h2>
              <p className="text-xs text-slate-500 font-bold tracking-widest uppercase">Instant Pass Access</p>
           </div>
           <div className="relative w-64">
              <input 
                type="text" 
                placeholder="Search Plate..."
                value={vehicleSearch}
                onChange={e => setVehicleSearch(e.target.value)}
                className="w-full bg-black/40 border border-white/10 p-3 pl-10 rounded-xl text-xs font-bold"
              />
              <span className="absolute left-3 top-1/2 -translate-y-1/2 opacity-30">🔍</span>
           </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4">
           {registeredVehicles.filter(v => v.vehicle_number.toLowerCase().includes(vehicleSearch.toLowerCase())).map(v => (
             <motion.div
               key={v.id}
               whileHover={{ y: -5 }}
               className="p-4 bg-white/5 border border-white/10 rounded-2xl group hover:border-blue-500/50 transition-all cursor-pointer"
               onClick={() => {
                  setVehicleNumber(v.vehicle_number);
                  setVehicleType(v.vehicle_type);
                  toast.success(`Loaded ${v.vehicle_number}`);
               }}
             >
                <div className="flex justify-between items-start mb-2">
                   <span className="text-[10px] font-black text-blue-400 uppercase tracking-tighter">{v.vehicle_type}</span>
                   <span className="text-[10px] text-slate-600">ID: {v.id}</span>
                </div>
                <p className="text-lg font-mono font-black text-white group-hover:text-blue-400 transition-colors">{v.vehicle_number}</p>
                <p className="text-[9px] text-slate-500 font-bold truncate mt-1">{v.owner_name}</p>
                
                <div className="mt-4 pt-3 border-t border-white/5 flex justify-between items-center">
                   <span className="text-[10px] font-black text-green-500">₹{v.fastag_balance}</span>
                   <span className="text-[10px] text-slate-500 group-hover:text-blue-400">⚡ Load</span>
                </div>
             </motion.div>
           ))}
        </div>
      </section>

      {/* Futuristic Low Balance Modal */}
      <AnimatePresence>
        {lowBalanceData && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/90 backdrop-blur-xl z-[100] flex items-center justify-center p-6"
          >
            <motion.div 
              initial={{ scale: 0.9, y: 50 }}
              animate={{ scale: 1, y: 0 }}
              className="glass-premium p-10 rounded-[50px] border border-red-500/20 w-full max-w-lg shadow-[0_0_100px_rgba(239,68,68,0.15)] relative overflow-hidden"
            >
              {/* Animated background glow */}
              <div className="absolute -top-24 -right-24 w-48 h-48 bg-red-500/10 rounded-full blur-[80px]" />
              
              <div className="flex flex-col items-center text-center space-y-6 relative z-10">
                <div className="w-20 h-20 bg-red-500/20 rounded-full flex items-center justify-center shadow-[0_0_30px_rgba(239,68,68,0.3)] border border-red-500/30">
                  <span className="text-4xl animate-pulse">💳</span>
                </div>
                
                <div>
                  <h2 className="text-3xl font-black uppercase tracking-tighter text-red-500">Credits Exhausted</h2>
                  <p className="text-slate-500 font-bold text-xs tracking-widest uppercase">FastTag Balance Violation [402]</p>
                </div>

                <div className="grid grid-cols-2 gap-4 w-full bg-black/40 p-6 rounded-3xl border border-white/5">
                  <div className="text-left">
                    <p className="text-[10px] text-slate-500 font-black uppercase">Current Balance</p>
                    <p className="text-2xl font-black text-white">₹{lowBalanceData.balance}</p>
                  </div>
                  <div className="text-left">
                    <p className="text-[10px] text-slate-500 font-black uppercase">Required Fee</p>
                    <p className="text-2xl font-black text-blue-400">₹{lowBalanceData.required}</p>
                  </div>
                  <div className="col-span-2 pt-4 mt-2 border-t border-white/5 text-center">
                    <p className="text-[10px] text-red-400 font-black uppercase">Shortage Amount</p>
                    <p className="text-3xl font-black text-red-500">₹{(lowBalanceData.required - lowBalanceData.balance).toFixed(2)}</p>
                  </div>
                </div>

                <div className="w-full space-y-4">
                  <div className="flex gap-2">
                    {[200, 500, 1000].map(amt => (
                      <button 
                        key={amt}
                        onClick={() => setRechargeAmount(amt.toString())}
                        className={`flex-1 py-3 rounded-2xl font-black text-xs transition-all border ${rechargeAmount === amt.toString() ? 'bg-blue-600 border-blue-400 shadow-[0_0_20px_rgba(37,99,235,0.4)]' : 'bg-white/5 border-white/10 hover:bg-white/10'}`}
                      >
                        ₹{amt}
                      </button>
                    ))}
                  </div>

                  <div className="relative">
                    <input 
                      type="number"
                      value={rechargeAmount}
                      onChange={e => setRechargeAmount(e.target.value)}
                      placeholder="Custom Recharge"
                      className="w-full bg-black border border-white/10 p-5 rounded-3xl text-center font-black text-xl focus:border-blue-500 transition-all"
                    />
                    <div className="absolute right-6 top-1/2 -translate-y-1/2 text-blue-400 font-bold text-xs uppercase">INR</div>
                  </div>

                  <div className="flex gap-4">
                    <button 
                      onClick={() => setLowBalanceData(null)}
                      className="flex-1 py-5 bg-white/5 rounded-3xl font-black text-sm uppercase tracking-widest hover:bg-white/10"
                    >
                      Cancel
                    </button>
                    <motion.button 
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={handleInstantRecharge}
                      disabled={isRecharging}
                      className="flex-[2] py-5 bg-gradient-to-r from-blue-600 to-indigo-600 rounded-3xl font-black text-sm uppercase tracking-widest shadow-xl shadow-blue-500/20 disabled:opacity-50"
                    >
                      {isRecharging ? 'RECHARGING...' : 'INSTANT RECHARGE'}
                    </motion.button>
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Real-life Toll Receipt Modal */}
      <AnimatePresence>
        {showReceipt && transactionDetails && (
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
                 <h2 className="text-lg font-black tracking-tighter">FASTTAG DIGITAL PLAZA</h2>
                 <p className="text-[10px] font-bold">SECTOR-7A, SMART CITY EXPRESSWAY</p>
                 <p className="text-[10px]">GSTIN: 29AABCT1234F1Z1</p>
              </div>

              {/* Receipt Body */}
              <div className="space-y-3">
                 <div className="flex justify-between">
                    <span className="font-bold">RECIPT NO:</span>
                    <span className="font-black uppercase">{transactionDetails.receipt_number || 'N/A'}</span>
                 </div>
                 <div className="flex justify-between">
                    <span>DATE:</span>
                    <span className="font-bold">{new Date().toLocaleDateString()}</span>
                 </div>
                 <div className="flex justify-between">
                    <span>TIME:</span>
                    <span className="font-bold">{new Date().toLocaleTimeString()}</span>
                 </div>
                 
                 <div className="border-t border-dashed border-black pt-3">
                    <div className="flex justify-between text-base">
                       <span className="font-black">VEHICLE NO:</span>
                       <span className="font-black uppercase">{transactionDetails.vehicle_number}</span>
                    </div>
                    <div className="flex justify-between">
                       <span>CATEGORY:</span>
                       <span className="font-bold uppercase">{transactionDetails.vehicle_type}</span>
                    </div>
                    <div className="flex justify-between">
                       <span>LANE:</span>
                       <span className="font-bold">LANE 0{transactionDetails.lane_number || '1'}</span>
                    </div>
                 </div>

                 <div className="border-t-2 border-black pt-4 pb-2">
                    <div className="flex justify-between items-baseline">
                       <span className="text-xs">TOTAL FARE:</span>
                       <span className="text-2xl font-black italic">₹{transactionDetails.amount}.00</span>
                    </div>
                    <div className="flex justify-between text-[10px] font-bold">
                       <span>PAYMENT MODE:</span>
                       <span className="uppercase">{transactionDetails.payment_method?.replace('_', ' ')}</span>
                    </div>
                 </div>

                 <div className="bg-black/5 p-4 rounded flex flex-col items-center gap-2 border border-black/10">
                    <QRCodeCanvas value={transactionDetails.receipt_number || 'VOID'} size={80} level="L" bgColor="#00000000" />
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
