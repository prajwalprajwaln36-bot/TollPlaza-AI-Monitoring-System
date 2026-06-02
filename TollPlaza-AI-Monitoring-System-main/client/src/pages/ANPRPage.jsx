import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import api from '../api/axios'
import { toast } from 'react-hot-toast'
import DynamicPlateCapture from '../components/DynamicPlateCapture'
import CameraFeedPreview from '../components/CameraFeedPreview'

export default function ANPRPage() {
  const [cameras, setCameras] = useState([])
  const [selectedCamera, setSelectedCamera] = useState('')
  const [detecting, setDetecting] = useState(false)
  const [result, setResult] = useState(null)
  const [logs, setLogs] = useState([])
  const [selectionMode, setSelectionMode] = useState(false)
  const [selectedIds, setSelectedIds] = useState([])
  const [scanPhase, setScanPhase] = useState('idle')
  const [logsLoading, setLogsLoading] = useState(true)
  const [detectError, setDetectError] = useState(null)
  const [longPressTimer, setLongPressTimer] = useState(null)


  useEffect(() => {
    api.get('/cameras').then(res => {
      setCameras(res.data)
      const preferred = res.data.find(c => c.camera_type === 'anpr' && c.status === 'active')
        || res.data.find(c => c.status === 'active')
        || res.data[0]
      if (preferred) setSelectedCamera(preferred.camera_id)
    }).catch(() => toast.error('Failed to load cameras'))
    fetchLogs()
  }, [])

  const fetchLogs = async () => {
    try {
      setLogsLoading(true)
      const res = await api.get('/anpr/logs')
      setLogs(res.data)
    } catch (err) {
      toast.error('Failed to load detection logs')
    } finally {
      setLogsLoading(false)
    }
  }

  const selectedCameraMeta = cameras.find(c => c.camera_id === selectedCamera)
  const isCameraInactive = selectedCameraMeta && selectedCameraMeta.status !== 'active'

  const wait = (ms) => new Promise(resolve => setTimeout(resolve, ms))

  const handleDetect = async () => {
    if (!selectedCamera || isCameraInactive) {
      toast.error(isCameraInactive ? 'Selected camera is offline' : 'Select a camera first')
      return
    }

    setDetecting(true)
    setDetectError(null)
    setResult(null)
    setScanPhase('framing')

    const detectionPromise = api.post('/anpr/detect', { camera_id: selectedCamera })

    try {
      await wait(500)
      setScanPhase('ocr')
      await wait(700)
      setScanPhase('matching')

      const res = await detectionPromise
      setResult(res.data)
      fetchLogs()

      if (res.data.match_status === 'blacklisted') {
        toast.error('Blocked vehicle detected!')
      } else if (res.data.match_status === 'matched') {
        toast.success(`Plate matched: ${res.data.detected_plate}`)
      } else {
        toast.success(`Plate detected: ${res.data.detected_plate}`)
      }
    } catch (err) {
      const message = err.response?.data?.message || 'Detection failed'
      setDetectError(message)
      toast.error(message)
    } finally {
      setDetecting(false)
      setScanPhase('idle')
    }
  }

  const handleLongPressStart = (id) => {
    const timer = setTimeout(() => {
      setSelectionMode(true)
      setSelectedIds([id])
      toast.success('Bulk Selection Mode Active')
    }, 700)
    setLongPressTimer(timer)
  }

  const handleLongPressEnd = () => {
    if (longPressTimer) clearTimeout(longPressTimer)
  }

  const toggleSelect = (id) => {
    if (selectedIds.includes(id)) {
      setSelectedIds(prev => prev.filter(item => item !== id))
    } else {
      setSelectedIds(prev => [...prev, id])
    }
  }

  const handleSelectAll = () => {
    if (selectedIds.length === logs.length) {
      setSelectedIds([])
    } else {
      setSelectedIds(logs.map(log => log.id))
    }
  }

  const deleteSelected = async () => {
    if (selectedIds.length === 0) return
    try {
      await api.post('/anpr/logs/bulk-delete', { ids: selectedIds })
      setLogs(prev => prev.filter(log => !selectedIds.includes(log.id)))
      setSelectedIds([])
      setSelectionMode(false)
      toast.success('Selected records purged')
    } catch (err) {
      toast.error('Bulk deletion failed')
    }
  }

  const clearAll = async () => {
    if (!confirm('Are you sure you want to PURGE ALL detection logs? This cannot be undone.')) return
    try {
      await api.delete('/anpr/logs/clear')
      setLogs([])
      setSelectionMode(false)
      toast.success('Detection logs wiped clean')
    } catch (err) {
      toast.error('Failed to clear logs')
    }
  }


  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="p-8"
    >
      <h1 className="text-3xl font-bold gradient-text mb-8">🤖 AI Number Plate Recognition</h1>

      {/* Detection Panel */}
      <div className="grid grid-cols-2 gap-6 mb-8">
        <motion.div
          whileHover={{ scale: 1.01 }}
          className="glass p-6 rounded-2xl"
        >
          <h3 className="text-xl font-semibold mb-4">Scan & Detect</h3>
          <div className="space-y-4">
            <select
              value={selectedCamera}
              onChange={e => setSelectedCamera(e.target.value)}
              className="w-full p-3 bg-slate-800/50 border border-slate-700 rounded-lg"
            >
              {cameras.map(cam => (
                <option key={cam.camera_id} value={cam.camera_id} disabled={cam.status !== 'active'}>
                  {cam.camera_id} - {cam.location}{cam.status !== 'active' ? ' (offline)' : ''}
                </option>
              ))}
            </select>

            {isCameraInactive && (
              <p className="text-sm font-black uppercase tracking-widest text-orange-400">
                Camera offline — activate it in Settings or CCTV Monitor before scanning.
              </p>
            )}

            <motion.button
              whileTap={{ scale: 0.95 }}
              onClick={handleDetect}
              disabled={detecting || isCameraInactive}
              className="w-full py-3 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 rounded-xl font-semibold disabled:opacity-50"
            >
              {detecting
                ? scanPhase === 'framing' ? '📡 Acquiring Frame...'
                : scanPhase === 'ocr' ? '🔤 Running OCR...'
                : scanPhase === 'matching' ? '🔍 Matching Registry...'
                : '🔍 Scanning...'
                : '📸 Detect Plate'}
            </motion.button>
          </div>

          <CameraFeedPreview
            detecting={detecting}
            scanPhase={scanPhase}
            cameraLabel={selectedCameraMeta ? `${selectedCameraMeta.camera_id} · ${selectedCameraMeta.location}` : 'Live Feed'}
            detectedPlate={result?.detected_plate}
            boundingBox={result?.boundingBox}
            confidence={result?.confidence}
          />

        </motion.div>
        {/* Result Panel */}
        <motion.div className="glass p-6 rounded-2xl relative overflow-hidden">
          <h3 className="text-xl font-semibold mb-4">Detection Result</h3>
          {result ? (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-6"
            >
              <DynamicPlateCapture 
                plate={result.detected_plate} 
                confidence={result.confidence}
                status={result.match_status}
                loading={detecting}
                frameId={result.ocr_image_url}
              />

                <div className="text-center">
                <div className={`text-4xl font-mono font-black tracking-widest ${
                  result.match_status === 'matched' ? 'text-green-400' :
                  result.match_status === 'blacklisted' ? 'text-red-500' : 'text-yellow-400'
                }`}>
                  {result.detected_plate}
                </div>
                <p className="text-sm text-slate-500 font-bold uppercase mt-1">Plate Authentication Token</p>
              </div>

              <motion.div className="grid grid-cols-2 gap-4">
                  <div className="bg-slate-800/40 p-3 rounded-xl border border-white/5">
                  <p className="text-sm text-slate-500 font-black uppercase">Region</p>
                  <p className="text-sm font-bold text-blue-400">{result.region}</p>
                </div>
                  <div className="bg-slate-800/40 p-3 rounded-xl border border-white/5">
                  <p className="text-sm text-slate-500 font-black uppercase">AI Model Guess</p>
                  <p className="text-sm font-bold text-purple-400">{result.model}</p>
                </div>
                  <div className="bg-slate-800/40 p-3 rounded-xl border border-white/5">
                  <p className="text-sm text-slate-500 font-black uppercase">OCR Engine</p>
                  <p className="text-sm font-bold text-cyan-400">{result.ocr_engine || 'Sentinel-OCR v2.4'}</p>
                </div>
                  <div className="bg-slate-800/40 p-3 rounded-xl border border-white/5">
                  <p className="text-sm text-slate-500 font-black uppercase">Processing Time</p>
                  <p className="text-sm font-bold text-white">{result.processing_ms != null ? `${result.processing_ms} ms` : '—'}</p>
                </div>
              </motion.div>

              <div className="space-y-2">
                <div className="flex justify-between items-end">
                  <span className="text-sm font-black text-slate-500 uppercase">Detection Confidence</span>
                  <span className="font-black text-blue-400 text-lg">{result.confidence}%</span>
                </div>
                <div className="w-full h-1.5 bg-slate-700 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-1000 ${
                      result.confidence > 90 ? 'bg-green-500' : result.confidence > 70 ? 'bg-yellow-500' : 'bg-red-500'
                    }`}
                    style={{ width: `${result.confidence}%` }}
                  />
                </div>
                  <div className="flex justify-between bg-black/40 p-3 rounded-xl border border-white/5 mt-4">
                  <span className="text-sm font-black text-slate-400 uppercase">System Status</span>
                  <span className={`text-sm font-black uppercase tracking-widest ${
                    result.match_status === 'matched' ? 'text-green-400' :
                    result.match_status === 'blacklisted' ? 'text-red-500 animate-pulse' : 'text-yellow-400'
                  }`}>
                    {result.match_status === 'blacklisted' ? '🚨 BLACKLISTED' : result.match_status}
                  </span>
                </div>
                {result.vehicle && (
                  <div className="mt-4 p-4 bg-blue-500/5 rounded-xl border border-blue-500/20 space-y-3">
                    <motion.div className="flex justify-between mb-2">
                       <span className="text-sm text-slate-500 font-black uppercase">Identity</span>
                       <span className="text-sm text-blue-400 font-black uppercase">Verified</span>
                    </motion.div>
                    <p className="font-black text-sm">{result.vehicle.owner_name}</p>
                    <div className="grid grid-cols-2 gap-3 text-sm">
                       <motion.div>
                          <p className="text-sm text-slate-500 font-black uppercase">Vehicle Class</p>
                          <p className="font-black capitalize text-white">{result.vehicle.vehicle_type}</p>
                       </motion.div>
                       <motion.div>
                          <p className="text-sm text-slate-500 font-black uppercase">Toll Fee</p>
                          <p className="font-black text-emerald-400">₹{result.vehicle.toll_amount}</p>
                       </motion.div>
                       {result.vehicle.rfid_tag && (
                         <motion.div>
                            <p className="text-sm text-slate-500 font-black uppercase">RFID Tag</p>
                            <p className="font-mono text-sm text-white">{result.vehicle.rfid_tag}</p>
                         </motion.div>
                       )}
                       {result.vehicle.wallet_balance != null && (
                         <motion.div>
                            <p className="text-sm text-slate-500 font-black uppercase">FastTag Balance</p>
                            <p className="font-black text-blue-300">₹{result.vehicle.wallet_balance}</p>
                         </motion.div>
                       )}
                    </div>
                    {result.vehicle.is_emergency && (
                      <p className="text-sm font-black uppercase tracking-widest text-red-400">Emergency vehicle — auto-pass eligible</p>
                    )}
                  </div>
                )}
              </div>
            </motion.div>

          ) : detecting ? (
            <div className="h-full flex flex-col items-center justify-center text-slate-400 space-y-3 py-16">
              <motion.div className="w-10 h-10 border-2 border-blue-500/30 border-t-blue-400 rounded-full animate-spin" />
              <p className="text-sm font-black uppercase tracking-widest">Awaiting OCR Result...</p>
            </div>
          ) : detectError ? (
            <div className="h-full flex flex-col items-center justify-center text-red-400 space-y-2 py-16">
              <p className="text-2xl">⚠️</p>
              <p className="text-sm font-bold text-center max-w-xs">{detectError}</p>
            </div>
          ) : (
            <div className="h-full flex items-center justify-center text-slate-500">
              <p>Select a camera and start detection</p>
            </div>
          )}
        </motion.div>
      </div>

      <div className="glass rounded-2xl overflow-hidden mt-8">
        <div className="p-6 border-b border-white/5 flex justify-between items-center bg-slate-800/20">
          <div>
            <h3 className="text-xl font-bold uppercase tracking-tighter">Detection Registry</h3>
            <p className="text-sm text-slate-500 font-bold tracking-widest uppercase">
              {selectionMode ? `${selectedIds.length} ITEMS SELECTED` : 'Holographic Stream'}
            </p>
          </div>
          <div className="flex gap-3">
            {selectionMode ? (
              <>
                <button 
                  onClick={handleSelectAll}
                  className="px-4 py-2 bg-blue-600/20 text-blue-400 border border-blue-500/30 rounded-lg text-sm font-black uppercase tracking-widest transition-all"
                >
                  {selectedIds.length === logs.length ? 'Deselect All' : 'Select All'}
                </button>
                <button 
                  onClick={deleteSelected}
                  className="px-4 py-2 bg-red-600 hover:bg-red-500 text-white rounded-lg text-sm font-black uppercase tracking-widest transition-all"
                >
                  Delete Selected
                </button>
                <button 
                  onClick={() => { setSelectionMode(false); setSelectedIds([]); }}
                  className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg text-sm font-black uppercase tracking-widest transition-all"
                >
                  Cancel
                </button>
              </>
            ) : (
              <button 
                onClick={clearAll}
                className="px-4 py-2 bg-white/5 hover:bg-red-500/20 text-red-400 border border-red-500/30 rounded-lg text-sm font-black uppercase tracking-widest transition-all"
              >
                Clear All Logs
              </button>
            )}
          </div>
        </div>
        <div className="overflow-x-auto max-h-[600px] overflow-y-auto custom-scrollbar">
          <table className="w-full">
            <thead className="bg-slate-800/50 sticky top-0 z-10 backdrop-blur-md">
              <tr>
                {selectionMode && <th className="px-6 py-4 text-left text-sm font-semibold w-10">Select</th>}
                {['Time', 'Camera', 'Detected Plate', 'Confidence', 'Status', 'Vehicle'].map(h => (
                  <th key={h} className="px-6 py-4 text-left text-sm font-black text-slate-400 uppercase tracking-widest">{h}</th>
                ))}
              </tr>
            </thead>

          <tbody>
            {logsLoading ? (
              <tr>
                <td colSpan={selectionMode ? 7 : 6} className="px-6 py-12 text-center text-slate-500 text-sm">
                  Loading detection registry...
                </td>
              </tr>
            ) : logs.length === 0 ? (
              <tr>
                <td colSpan={selectionMode ? 7 : 6} className="px-6 py-12 text-center text-slate-500 text-sm">
                  No detections yet. Run a scan to populate the registry.
                </td>
              </tr>
            ) : logs.map((log, i) => (
              <motion.tr
                key={log.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.05 }}
                onMouseDown={() => handleLongPressStart(log.id)}
                onMouseUp={handleLongPressEnd}
                onMouseLeave={handleLongPressEnd}
                onTouchStart={() => handleLongPressStart(log.id)}
                onTouchEnd={handleLongPressEnd}
                className={`border-t border-white/5 hover:bg-white/[0.02] transition-colors cursor-pointer ${selectedIds.includes(log.id) ? 'bg-blue-500/10' : ''}`}
                onClick={() => selectionMode && toggleSelect(log.id)}
              >
                {selectionMode && (
                  <td className="px-6 py-4">
                    <div className={`w-5 h-5 rounded border-2 flex items-center justify-center transition-all ${selectedIds.includes(log.id) ? 'bg-blue-500 border-blue-400' : 'border-slate-600'}`}>
                      {selectedIds.includes(log.id) && <span className="text-white text-sm">✓</span>}
                    </div>
                  </td>
                )}
                <td className="px-6 py-4">
                  <p className="text-sm font-bold text-white">{new Date(log.detection_time).toLocaleDateString()}</p>
                  <p className="text-sm text-slate-500 font-mono">{new Date(log.detection_time).toLocaleTimeString()}</p>
                </td>
                <td className="px-6 py-4">
                  <span className="px-3 py-1 bg-slate-800 border border-white/5 rounded-lg text-sm font-bold">{log.camera_id}</span>
                </td>
                <td className="px-6 py-4 font-mono font-bold text-sm">{log.detected_plate}</td>
                <td className="px-6 py-4">
                  <span className={`px-2 py-1 rounded text-sm font-black uppercase ${
                    log.confidence > 90 ? 'bg-green-500/10 text-green-400' :
                    log.confidence > 70 ? 'bg-yellow-500/10 text-yellow-400' : 'bg-red-500/10 text-red-400'
                  }`}>
                    {log.confidence}%
                  </span>
                </td>
                <td className="px-6 py-4">
                  <span className={`px-2 py-1 rounded text-[10px] font-black uppercase ${
                    log.match_status === 'matched' ? 'bg-green-500/10 text-green-400' :
                    log.match_status === 'mismatched' ? 'bg-yellow-500/10 text-yellow-400' : 
                    log.match_status === 'blacklisted' ? 'bg-red-500/10 text-red-400' : 'bg-slate-500/10 text-slate-400'
                  }`}>
                    {log.match_status}
                  </span>
                </td>
                <td className="px-6 py-4">
                  <span className="text-xs font-bold text-blue-400">{log.vehicle_number || '-'}</span>
                </td>
              </motion.tr>
            ))}

          </tbody>
        </table>
      </div>
    </div>
  </motion.div>
  )
}
