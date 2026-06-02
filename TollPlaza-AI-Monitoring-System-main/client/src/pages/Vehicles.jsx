import { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { QRCodeCanvas } from 'qrcode.react'
import api from '../api/axios'
import { toast } from 'react-hot-toast'

export default function Vehicles() {
  const [vehicles, setVehicles] = useState([])
  const [search, setSearch] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [showQR, setShowQR] = useState(false)
  const [selectedVehicle, setSelectedVehicle] = useState(null)
  const [editing, setEditing] = useState(null)
  const [selectedIds, setSelectedIds] = useState([])
  const [selectionMode, setSelectionMode] = useState(false)
  const longPressTimer = useRef(null)
  const [form, setForm] = useState({
    vehicle_number: '', 
    vehicle_type: 'car', 
    owner_name: '', 
    rfid_tag: '', 
    phone_number: '', 
    address: '',
    is_emergency: false,
    initial_balance: 500
  })

  useEffect(() => { fetchVehicles() }, [])

  const fetchVehicles = async () => {
    try {
      const res = await api.get('/vehicles')
      setVehicles(res.data)
    } catch (err) {
      toast.error('Failed to fetch vehicles')
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      if (editing) {
        await api.put(`/vehicles/${editing.id}`, form)
        toast.success('Vehicle updated!')
      } else {
        const res = await api.post('/vehicles', form)
        const newVehicle = { ...form, id: res.data.id }
        setSelectedVehicle(newVehicle)
        setShowQR(true)
        toast.success('Vehicle registered! Pass generated.')
      }
      setShowModal(false)
      setEditing(null)
      setForm({ 
        vehicle_number: '', vehicle_type: 'car', owner_name: '', rfid_tag: '', 
        phone_number: '', address: '', is_emergency: false, initial_balance: 500 
      })
      fetchVehicles()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error')
    }
  }

  const handleDelete = async (id) => {
    if (!confirm('Delete this vehicle?')) return
    try {
      await api.delete(`/vehicles/${id}`)
      toast.success('Vehicle deleted!')
      setSelectedIds(prev => prev.filter(item => item !== id))
      fetchVehicles()
    } catch (err) {
      toast.error('Failed to delete vehicle')
    }
  }

  const handleBulkDelete = async () => {
    if (!confirm(`Delete ${selectedIds.length} selected vehicles?`)) return
    try {
      await Promise.all(selectedIds.map(id => api.delete(`/vehicles/${id}`)))
      toast.success(`${selectedIds.length} vehicles deleted!`)
      setSelectedIds([])
      fetchVehicles()
    } catch (err) {
      toast.error('Bulk delete failed')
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
    setSelectedIds(prev => 
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    )
  }

  const handleSelectAll = () => {
    if (selectedIds.length === filtered.length) {
      setSelectedIds([])
    } else {
      setSelectedIds(filtered.map(v => v.id))
    }
  }

  const handleQRPay = (vehicle) => {
    setSelectedVehicle(vehicle)
    setShowQR(true)
  }

  const processQRPayment = async () => {
    try {
      await api.post('/transactions', {
        vehicle_id: selectedVehicle.id,
        toll_lane_id: 1,
        payment_method: 'qr_code'
      })
      toast.success('QR Payment successful!')
      setShowQR(false)
      fetchVehicles()
    } catch (err) {
      toast.error('Payment failed')
    }
  }

  const handleExport = () => {
    const csv = vehicles.map(v =>
      `${v.vehicle_number},${v.vehicle_type},${v.owner_name},${v.rfid_tag || 'N/A'}`
    ).join('\n')
    const blob = new Blob([`Vehicle Number,Type,Owner,RRFID\n${csv}`], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `vehicles-${Date.now()}.csv`
    a.click()
    URL.revokeObjectURL(url)
    toast.success('Vehicles exported!')
  }

  const filtered = search
    ? vehicles.filter(v =>
        v.vehicle_number.toLowerCase().includes(search.toLowerCase()) ||
        v.owner_name.toLowerCase().includes(search.toLowerCase())
      )
    : vehicles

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
          🚗 Vehicle Management
        </motion.h1>
        <div className="flex gap-3">
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={handleExport}
            className="px-4 py-2 glass rounded-xl hover:bg-slate-800/30"
          >
            📥 Export
          </motion.button>
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => {
              setEditing(null)
              setForm({ vehicle_number: '', vehicle_type: 'car', owner_name: '', rfid_tag: '', is_emergency: false })
              setShowModal(true)
            }}
            className="px-6 py-3 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 rounded-xl font-semibold"
          >
            + Add Vehicle
          </motion.button>
        </div>
      </div>

      {/* Search Bar & Bulk Actions */}
      <div className="flex gap-4 items-center mb-6">
        <div className="flex-1">
          <input
            type="text"
            placeholder="🔍 Search by vehicle number or owner..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full p-4 bg-slate-800/50 border border-slate-700 rounded-xl focus:outline-none focus:border-blue-500 transition"
          />
        </div>
        <AnimatePresence>
          {selectionMode && (
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.8, opacity: 0 }}
              className="flex gap-2"
            >
              <button
                onClick={handleSelectAll}
                className="px-4 py-2 bg-blue-600/20 text-blue-400 border border-blue-500/30 rounded-xl font-bold hover:bg-blue-600/30 transition text-xs"
              >
                {selectedIds.length === filtered.length ? 'Deselect All' : 'Select All'}
              </button>
              {selectedIds.length > 0 && (
                <button
                  onClick={handleBulkDelete}
                  className="px-6 py-4 bg-red-500/20 text-red-400 border border-red-500/30 rounded-xl font-bold hover:bg-red-500/30 transition flex items-center gap-2 text-xs"
                >
                  🗑️ Delete Selected ({selectedIds.length})
                </button>
              )}
              <button
                onClick={() => { setSelectionMode(false); setSelectedIds([]); }}
                className="px-6 py-4 glass border border-white/10 rounded-xl text-slate-400 hover:bg-white/5 transition text-xs"
              >
                Cancel
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Vehicle Cards (Mobile) / Table (Desktop) */}
      <div className="hidden md:block">
        <div className="glass rounded-2xl overflow-hidden">
          <table className="w-full">
            <thead className="bg-slate-800/50 border-b border-slate-700">
              <tr>
                {selectionMode && (
                  <th className="px-6 py-4 text-left">
                    <input 
                      type="checkbox" 
                      checked={selectedIds.length === filtered.length && filtered.length > 0}
                      onChange={handleSelectAll}
                      className="w-4 h-4 rounded accent-blue-500"
                    />
                  </th>
                )}
                {['Number', 'Type', 'Owner', 'RFID', 'Status', 'Actions'].map(h => (
                  <th key={h} className="px-6 py-4 text-left text-sm font-semibold">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((v, i) => (
                <motion.tr
                  key={v.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.05 }}
                  onMouseDown={() => handleLongPressStart(v.id)}
                  onMouseUp={handleLongPressEnd}
                  onMouseLeave={handleLongPressEnd}
                  onTouchStart={() => handleLongPressStart(v.id)}
                  onTouchEnd={handleLongPressEnd}
                  onClick={() => selectionMode && toggleSelect(v.id)}
                  className={`border-t border-slate-700 hover:bg-slate-800/30 transition cursor-pointer select-none ${selectedIds.includes(v.id) ? 'bg-blue-500/5' : ''}`}
                >

                  {selectionMode && (
                    <td className="px-6 py-4">
                      <input 
                        type="checkbox" 
                        checked={selectedIds.includes(v.id)}
                        onChange={() => toggleSelect(v.id)}
                        className="w-4 h-4 rounded accent-blue-500"
                      />
                    </td>
                  )}
                  <td className="px-6 py-4 font-mono font-bold text-blue-400">{v.vehicle_number}</td>
                  <td className="px-6 py-4">
                    <span className="capitalize">{v.vehicle_type}</span>
                    {v.is_emergency && <span className="ml-2 text-xs bg-red-500/20 text-red-400 px-2 py-1 rounded">🚑 Emergency</span>}
                  </td>
                  <td className="px-6 py-4">{v.owner_name}</td>
                  <td className="px-6 py-4 font-mono text-sm">{v.rfid_tag || '-'}</td>
                  <td className="px-6 py-4">
                    <span className={`px-3 py-1 rounded-full text-xs ${v.is_emergency ? 'bg-red-500/20 text-red-400' : 'bg-green-500/20 text-green-400'}`}>
                      {v.is_emergency ? 'Emergency' : 'Normal'}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex gap-2 flex-wrap">
                      <motion.button
                        whileHover={{ scale: 1.1 }}
                        whileTap={{ scale: 0.9 }}
                        onClick={() => handleQRPay(v)}
                        className="px-3 py-1 bg-purple-500/20 text-purple-400 rounded text-xs"
                      >
                        📱 QR Pay
                      </motion.button>
                      <motion.button
                        whileHover={{ scale: 1.1 }}
                        whileTap={{ scale: 0.9 }}
                        onClick={() => { setEditing(v); setForm(v); setShowModal(true) }}
                        className="px-3 py-1 bg-yellow-500/20 text-yellow-400 rounded text-xs"
                      >
                        Edit
                      </motion.button>
                      <motion.button
                        whileHover={{ scale: 1.1 }}
                        whileTap={{ scale: 0.9 }}
                        onClick={() => handleDelete(v.id)}
                        className="px-3 py-1 bg-red-500/20 text-red-400 rounded text-xs"
                      >
                        Delete
                      </motion.button>
                    </div>
                  </td>
                </motion.tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile Card View */}
      <div className="md:hidden space-y-4">
        {filtered.map((v, i) => (
          <motion.div
            key={v.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
            onMouseDown={() => handleLongPressStart(v.id)}
            onMouseUp={handleLongPressEnd}
            onMouseLeave={handleLongPressEnd}
            onTouchStart={() => handleLongPressStart(v.id)}
            onTouchEnd={handleLongPressEnd}
            onClick={() => selectionMode && toggleSelect(v.id)}
            className={`glass p-4 rounded-xl relative cursor-pointer select-none ${selectedIds.includes(v.id) ? 'border-blue-500/50' : 'border-white/5'}`}
          >
            {selectionMode && (
              <div className="absolute top-4 right-4">
                <input 
                  type="checkbox" 
                  checked={selectedIds.includes(v.id)}
                  onChange={() => toggleSelect(v.id)}
                  className="w-5 h-5 rounded accent-blue-500"
                />
              </div>
            )}
            <div className="flex justify-between items-start mb-2">
              <div>
                <h3 className="font-mono font-bold text-blue-400">{v.vehicle_number}</h3>
                <p className="text-sm text-slate-400">{v.owner_name}</p>
              </div>

              {v.is_emergency && (
                <span className="bg-red-500/20 text-red-400 px-2 py-1 rounded text-xs">🚑 Emergency</span>
              )}
            </div>
            <div className="flex gap-2 mt-3">
              <button onClick={() => handleQRPay(v)} className="flex-1 py-2 bg-purple-500/20 text-purple-400 rounded-lg text-sm">
                📱 QR Pay
              </button>
              <button onClick={() => { setEditing(v); setForm(v); setShowModal(true) }} className="flex-1 py-2 bg-yellow-500/20 text-yellow-400 rounded-lg text-sm">
                Edit
              </button>
              <button onClick={() => handleDelete(v.id)} className="flex-1 py-2 bg-red-500/20 text-red-400 rounded-lg text-sm">
                Delete
              </button>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Add/Edit Modal */}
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
              <h2 className="text-2xl font-bold mb-6">{editing ? 'Edit' : 'Add'} Vehicle</h2>
              <form onSubmit={handleSubmit} className="space-y-4">
                <input
                  type="text" placeholder="Vehicle Number" value={form.vehicle_number}
                  onChange={e => setForm({...form, vehicle_number: e.target.value.toUpperCase()})}
                  required
                  className="w-full p-3 bg-slate-800/50 border border-slate-700 rounded-lg focus:border-blue-500 transition"
                />
                <select
                  value={form.vehicle_type}
                  onChange={e => setForm({...form, vehicle_type: e.target.value})}
                  className="w-full p-3 bg-slate-800/50 border border-slate-700 rounded-lg"
                >
                  <option value="bike">🏍️ Bike</option>
                  <option value="car">🚗 Car</option>
                  <option value="truck">🚚 Truck</option>
                  <option value="bus">🚌 Bus</option>
                  <option value="emergency">🚑 Emergency</option>
                </select>
                <input
                  type="text" placeholder="Owner Name" value={form.owner_name}
                  onChange={e => setForm({...form, owner_name: e.target.value})}
                  required
                  className="w-full p-3 bg-slate-800/50 border border-slate-700 rounded-lg focus:border-blue-500 transition"
                />
                <div className="grid grid-cols-2 gap-4">
                  <input
                    type="tel" placeholder="Phone Number" value={form.phone_number}
                    onChange={e => setForm({...form, phone_number: e.target.value})}
                    required
                    className="w-full p-3 bg-slate-800/50 border border-slate-700 rounded-lg focus:border-blue-500"
                  />
                  <input
                    type="number" placeholder="Initial Balance" value={form.initial_balance}
                    onChange={e => setForm({...form, initial_balance: e.target.value})}
                    className="w-full p-3 bg-slate-800/50 border border-slate-700 rounded-lg focus:border-blue-500"
                  />
                </div>
                <textarea
                  placeholder="Address" value={form.address}
                  onChange={e => setForm({...form, address: e.target.value})}
                  className="w-full p-3 bg-slate-800/50 border border-slate-700 rounded-lg focus:border-blue-500"
                  rows="2"
                ></textarea>
                <input
                  type="text" placeholder="RFID Tag (optional)" value={form.rfid_tag}
                  onChange={e => setForm({...form, rfid_tag: e.target.value})}
                  className="w-full p-3 bg-slate-800/50 border border-slate-700 rounded-lg"
                />
                <label className="flex items-center gap-3 p-3 bg-slate-800/30 rounded-lg cursor-pointer">
                  <input
                    type="checkbox" checked={form.is_emergency}
                    onChange={e => setForm({...form, is_emergency: e.target.checked})}
                    className="w-5 h-5 rounded"
                  />
                  <span>🚑 Emergency Vehicle (Auto-pass enabled)</span>
                </label>
                <div className="flex gap-4 pt-4">
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    type="submit"
                    className="flex-1 py-3 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 rounded-xl font-semibold"
                  >
                    {editing ? 'Update' : 'Add'}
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

      {/* QR Pass Modal */}
      <AnimatePresence>
        {showQR && selectedVehicle && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/80 backdrop-blur-md flex items-center justify-center z-50 p-4"
          >
            <motion.div
              initial={{ scale: 0.9 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.9 }}
              className="glass p-8 rounded-3xl w-full max-w-sm text-center border border-white/10"
            >
              <h2 className="text-2xl font-bold mb-1">🎟️ Smart Toll Pass</h2>
              <p className="text-blue-400 text-xs font-bold uppercase tracking-widest mb-6">Digital Credential</p>
              
              <div className="bg-white p-4 rounded-2xl mx-auto w-fit mb-6 shadow-[0_0_50px_rgba(255,255,255,0.1)]">
                <QRCodeCanvas 
                  value={`--- TOLL PLAZA PASS ---\nVEHICLE: ${selectedVehicle.vehicle_number}\nTYPE: ${selectedVehicle.vehicle_type}\nOWNER: ${selectedVehicle.owner_name}\nID: ${selectedVehicle.id}\n-----------------------`} 
                  size={200}
                  level="H"
                />
              </div>

              <div className="space-y-4 mb-8">
                 <div className="flex justify-between text-sm border-b border-white/5 pb-2">
                    <span className="text-slate-500">Plate Number</span>
                    <span className="font-mono font-bold">{selectedVehicle.vehicle_number}</span>
                 </div>
                 <div className="flex justify-between text-sm border-b border-white/5 pb-2">
                    <span className="text-slate-500">Pass Status</span>
                    <span className="text-green-400 font-bold">ACTIVE</span>
                 </div>
              </div>

              <div className="flex flex-col gap-3">
                <button
                  onClick={() => {
                    const canvas = document.querySelector('canvas')
                    const url = canvas.toDataURL('image/png')
                    const a = document.createElement('a')
                    a.href = url
                    a.download = `Pass-${selectedVehicle.vehicle_number}.png`
                    a.click()
                  }}
                  className="w-full py-3 bg-blue-600 hover:bg-blue-500 rounded-xl font-bold flex items-center justify-center gap-2"
                >
                  📥 DOWNLOAD PASS
                </button>
                <button
                  onClick={() => setShowQR(false)}
                  className="w-full py-3 bg-white/5 hover:bg-white/10 rounded-xl text-slate-400 text-sm font-bold"
                >
                  Close Portal
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}
