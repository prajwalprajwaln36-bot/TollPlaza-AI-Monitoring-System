import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { toast } from 'react-hot-toast'
import { motion, AnimatePresence } from 'framer-motion'

export default function Register() {
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    phone: '',
    role: 'USER'
  })
  
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [isSuccessModal, setIsSuccessModal] = useState(false)
  const { register, loading } = useAuth()
  const navigate = useNavigate()

  // Calculate password strength
  const getPasswordStrength = (pass) => {
    if (!pass) return { score: 0, text: 'No cipher input', color: 'bg-slate-800' }
    let score = 0
    if (pass.length >= 6) score++
    if (/[A-Z]/.test(pass)) score++
    if (/[0-9]/.test(pass)) score++
    if (/[^a-zA-Z0-9]/.test(pass)) score++
    
    switch (score) {
      case 1: return { score: 1, text: 'WEAK CIPHER', color: 'bg-red-500 shadow-[0_0_10px_#ef4444]' }
      case 2: return { score: 2, text: 'MODERATE CIPHER', color: 'bg-orange-500 shadow-[0_0_10px_#f97316]' }
      case 3: return { score: 3, text: 'SECURE CIPHER', color: 'bg-yellow-500 shadow-[0_0_10px_#eab308]' }
      case 4: return { score: 4, text: 'FORTIFIED CIPHER', color: 'bg-green-500 shadow-[0_0_10px_#22c55e]' }
      default: return { score: 0, text: 'WEAK CIPHER', color: 'bg-red-500' }
    }
  }

  const strength = getPasswordStrength(form.password)

  const handleSubmit = async (e) => {
    e.preventDefault()

    if (form.password !== form.confirmPassword) {
      return toast.error('Security cipher mismatch: Passwords must match.')
    }

    if (form.password.length < 6) {
      return toast.error('Security cipher too short: At least 6 characters.')
    }

    try {
      await register(form.name, form.email, form.password, form.role, form.phone)
      
      // Trigger futuristic success popup overlay
      setIsSuccessModal(true)
      
      // Autoredirect to login after 2.5 seconds
      setTimeout(() => {
        setIsSuccessModal(false)
        navigate('/login')
      }, 2500)
    } catch (err) {
      toast.error(err.response?.data?.message || 'Registration failed')
    }
  }

  return (
    <div className="min-h-screen bg-[#070b13] flex items-center justify-center p-4 relative overflow-hidden text-white">
      {/* Background Cyber Grid */}
      <div className="absolute inset-0 cyber-grid opacity-15" />
      
      {/* Particle System */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        {[...Array(25)].map((_, i) => (
          <motion.div
            key={i}
            initial={{ y: -100, x: Math.random() * 100 + '%', scale: Math.random() * 0.5 + 0.5, opacity: Math.random() * 0.4 + 0.1 }}
            animate={{ y: '110vh' }}
            transition={{ 
              duration: Math.random() * 6 + 6, 
              repeat: Infinity, 
              ease: 'linear',
              delay: Math.random() * 6
            }}
            className="absolute w-[2px] h-[2px] bg-purple-400 rounded-full"
          />
        ))}
      </div>

      <motion.div
        initial={{ opacity: 0, y: 30, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.5 }}
        className="glass-premium p-8 rounded-[32px] w-full max-w-lg relative z-10 border-purple-500/25 overflow-hidden my-8"
      >
        {/* Holographic scanner line overlay */}
        <div className="absolute inset-0 pointer-events-none opacity-[0.08] z-0">
          <div className="scanner-line" />
        </div>

        {/* Header */}
        <div className="text-center mb-8 relative z-10">
          <motion.div
            animate={{ 
              filter: ['drop-shadow(0 0 5px rgba(168,85,247,0.3))', 'drop-shadow(0 0 15px rgba(168,85,247,0.7))', 'drop-shadow(0 0 5px rgba(168,85,247,0.3))'],
              rotateY: [0, 360]
            }}
            transition={{ 
              filter: { duration: 2, repeat: Infinity, ease: 'easeInOut' },
              rotateY: { duration: 8, repeat: Infinity, ease: 'linear' }
            }}
            className="text-6xl mb-3 inline-block"
          >
            🛡️
          </motion.div>
          <h1 className="text-4xl font-black tracking-tighter uppercase italic bg-gradient-to-r from-purple-400 via-pink-400 to-indigo-500 bg-clip-text text-transparent font-sans">
            Register Unit
          </h1>
          <p className="text-slate-500 mt-1 text-[10px] font-black uppercase tracking-[0.25em]">
            Plaza mainframe enlistment node
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 relative z-10">
          {/* Full Name & Phone - 2 Columns on desktop */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest">👤 Full Name</label>
              <input
                type="text"
                value={form.name}
                onChange={e => setForm({...form, name: e.target.value})}
                placeholder="John Doe"
                className="w-full px-4 py-3.5 bg-slate-950/60 border border-slate-800 focus:border-purple-500/80 focus:shadow-[0_0_15px_rgba(168,85,247,0.15)] rounded-2xl focus:outline-none transition-all placeholder-slate-700 text-sm font-semibold text-white"
                required
              />
            </div>
            <div className="space-y-2">
              <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest">📞 Phone Number</label>
              <input
                type="tel"
                value={form.phone}
                onChange={e => setForm({...form, phone: e.target.value})}
                placeholder="+91 9999999999"
                className="w-full px-4 py-3.5 bg-slate-950/60 border border-slate-800 focus:border-purple-500/80 focus:shadow-[0_0_15px_rgba(168,85,247,0.15)] rounded-2xl focus:outline-none transition-all placeholder-slate-700 text-sm font-semibold text-white"
              />
            </div>
          </div>

          {/* Email & Role Selection */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest">📧 Email Address</label>
              <input
                type="email"
                value={form.email}
                onChange={e => setForm({...form, email: e.target.value})}
                placeholder="name@tollplaza.ai"
                className="w-full px-4 py-3.5 bg-slate-950/60 border border-slate-800 focus:border-purple-500/80 focus:shadow-[0_0_15px_rgba(168,85,247,0.15)] rounded-2xl focus:outline-none transition-all placeholder-slate-700 text-sm font-semibold text-white"
                required
              />
            </div>
            <div className="space-y-2">
              <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest">🛡️ Personnel Role</label>
              <select
                value={form.role}
                onChange={e => setForm({...form, role: e.target.value})}
                className="w-full px-4 py-3.5 bg-slate-950 border border-slate-800 focus:border-purple-500/80 focus:shadow-[0_0_15px_rgba(168,85,247,0.15)] rounded-2xl focus:outline-none transition-all text-sm font-semibold text-slate-300"
                required
              >
                <option value="USER" className="bg-slate-900 text-white">User (Regular Access)</option>
                <option value="OPERATOR" className="bg-slate-900 text-white">Operator (Lane Control)</option>
                <option value="SECURITY" className="bg-slate-900 text-white">Security (Camera Monitor)</option>
                <option value="ACCOUNTANT" className="bg-slate-900 text-white">Accountant (Toll Ledger)</option>
                <option value="ADMIN" className="bg-slate-900 text-white">Administrator (Full Access)</option>
              </select>
            </div>
          </div>

          {/* Password & Confirm Password */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest">🔑 Password</label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={form.password}
                  onChange={e => setForm({...form, password: e.target.value})}
                  placeholder="••••••••"
                  className="w-full pl-4 pr-10 py-3.5 bg-slate-950/60 border border-slate-800 focus:border-purple-500/80 focus:shadow-[0_0_15px_rgba(168,85,247,0.15)] rounded-2xl focus:outline-none transition-all placeholder-slate-700 text-sm font-semibold text-white"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white transition-colors"
                >
                  {showPassword ? '👁️' : '🕶️'}
                </button>
              </div>
            </div>
            <div className="space-y-2">
              <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest">🔑 Confirm Password</label>
              <div className="relative">
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  value={form.confirmPassword}
                  onChange={e => setForm({...form, confirmPassword: e.target.value})}
                  placeholder="••••••••"
                  className="w-full pl-4 pr-10 py-3.5 bg-slate-950/60 border border-slate-800 focus:border-purple-500/80 focus:shadow-[0_0_15px_rgba(168,85,247,0.15)] rounded-2xl focus:outline-none transition-all placeholder-slate-700 text-sm font-semibold text-white"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white transition-colors"
                >
                  {showConfirmPassword ? '👁️' : '🕶️'}
                </button>
              </div>
            </div>
          </div>

          {/* Password Strength Meter */}
          {form.password && (
            <div className="space-y-2 p-4 bg-slate-950/40 rounded-2xl border border-white/[0.03]">
              <div className="flex justify-between items-center text-[9px] font-black tracking-widest">
                <span className="text-slate-500">CIPHER SECURITY BANDWIDTH</span>
                <span className="text-purple-400">{strength.text}</span>
              </div>
              <div className="h-2 w-full bg-slate-900 rounded-full overflow-hidden flex gap-1">
                {[...Array(4)].map((_, idx) => (
                  <div 
                    key={idx}
                    className={`h-full flex-1 rounded-full transition-all duration-500 ${
                      idx < strength.score ? strength.color : 'bg-slate-850'
                    }`}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Submit Button */}
          <motion.button
            whileHover={{ 
              scale: 1.02, 
              boxShadow: '0 0 25px rgba(168, 85, 247, 0.45)',
              backgroundColor: '#a855f7'
            }}
            whileTap={{ scale: 0.98 }}
            type="submit"
            disabled={loading}
            className="w-full py-4.5 bg-purple-600 rounded-2xl font-black text-xs uppercase tracking-widest text-white transition-all flex items-center justify-center gap-2 mt-4"
          >
            {loading ? (
              <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <>✨ ENLIST AS PERSONNEL</>
            )}
          </motion.button>
        </form>

        <div className="mt-8 pt-6 border-t border-slate-800/40 text-center relative z-10">
          <p className="text-slate-500 text-xs font-bold uppercase tracking-wider">
            Already Commissioned?{' '}
            <Link to="/login" className="text-purple-400 hover:text-purple-300 font-black">
              Login here
            </Link>
          </p>
        </div>
      </motion.div>

      {/* Futuristic Success Animation Modal Overlay */}
      <AnimatePresence>
        {isSuccessModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/90 backdrop-blur-md z-[150] flex flex-col items-center justify-center p-6 text-center"
          >
            <motion.div
              initial={{ scale: 0, rotate: -180 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ type: 'spring', damping: 15, stiffness: 200 }}
              className="w-24 h-24 bg-gradient-to-tr from-purple-500 to-indigo-500 rounded-full flex items-center justify-center text-4xl mb-6 shadow-[0_0_40px_rgba(168,85,247,0.5)] border border-purple-300/20"
            >
              ✓
            </motion.div>
            <h2 className="text-2xl md:text-3xl font-black text-purple-400 uppercase tracking-widest">
              Personnel Commissioned Successfully
            </h2>
            <p className="text-xs text-slate-500 font-mono max-w-sm mt-3 leading-relaxed">
              Generating holographic profile avatars. Injecting quantum database records. Synchronizing routing protocols...
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
