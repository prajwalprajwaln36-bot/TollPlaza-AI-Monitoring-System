import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { toast } from 'react-hot-toast'
import { motion, AnimatePresence } from 'framer-motion'

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [rememberMe, setRememberMe] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [isInitializing, setIsInitializing] = useState(false)
  const [isForgotPassword, setIsForgotPassword] = useState(false)
  const [forgotEmail, setForgotEmail] = useState('')
  const [logs, setLogs] = useState([])
  const { login, loading } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    const savedEmail = localStorage.getItem('rememberedEmail')
    if (savedEmail) {
      setEmail(savedEmail)
      setRememberMe(true)
    }
  }, [])

  const initializationSteps = [
    'Establishing secure quantum channel...',
    'Authenticating personnel credentials...',
    'Synchronizing database shards...',
    'Scanning camera streams & neural grid...',
    'Initializing AI Sentinel modules (V3.8)...',
    'Bypassing mainframe safety valves...',
    'Access granted. Welcome to TollPlaza Mainframe.'
  ]

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      const data = await login(email, password)
      
      if (rememberMe) {
        localStorage.setItem('rememberedEmail', email)
      } else {
        localStorage.removeItem('rememberedEmail')
      }

      setIsInitializing(true)
      
      // Simulate mainframe boot sequence logs
      for (let i = 0; i < initializationSteps.length; i++) {
        await new Promise(resolve => setTimeout(resolve, 500))
        setLogs(prev => [...prev, initializationSteps[i]])
      }

      await new Promise(resolve => setTimeout(resolve, 600))
      toast.success('Mainframe Access Authorized!')
      
      const role = data.user.role ? data.user.role.toUpperCase() : '';
      
      // Role-based dashboard redirects
      if (role === 'ADMIN') {
        navigate('/admin/dashboard')
      } else if (role === 'OPERATOR') {
        navigate('/operator/dashboard')
      } else if (role === 'SECURITY') {
        navigate('/security')
      } else if (role === 'ACCOUNTANT') {
        navigate('/payments')
      } else {
        navigate('/wallet')
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Access Denied: Invalid Security Cipher')
    }
  }

  const handleForgotPassword = (e) => {
    e.preventDefault()
    if (!forgotEmail) return toast.error('Personnel email is required')
    toast.success(`Security recovery cipher sent to: ${forgotEmail}`, {
      duration: 5000,
      icon: '🛡️'
    })
    setIsForgotPassword(false)
    setForgotEmail('')
  }

  return (
    <div className="min-h-screen bg-[#070b13] flex items-center justify-center p-4 relative overflow-hidden text-white">
      {/* Floating Particles in Background */}
      <div className="absolute inset-0 cyber-grid opacity-15" />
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
            className="absolute w-[2px] h-[2px] bg-teal-400 rounded-full"
          />
        ))}
      </div>

      <AnimatePresence mode="wait">
        {!isInitializing ? (
          <motion.div
            key="login-form-card"
            initial={{ opacity: 0, y: 30, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, scale: 1.05, filter: 'blur(12px)', transition: { duration: 0.4 } }}
            className="glass-premium p-8 rounded-[32px] w-full max-w-md relative z-10 border-teal-500/25 overflow-hidden"
          >
            {/* Holographic scanner line animation overlay */}
            <div className="absolute inset-0 pointer-events-none opacity-[0.08] z-0">
              <div className="scanner-line" />
            </div>

            <div className="text-center mb-8 relative z-10">
              <motion.div
                animate={{ 
                  filter: ['drop-shadow(0 0 5px rgba(20,184,166,0.3))', 'drop-shadow(0 0 15px rgba(20,184,166,0.7))', 'drop-shadow(0 0 5px rgba(20,184,166,0.3))'],
                  rotateY: [0, 360]
                }}
                transition={{ 
                  filter: { duration: 2, repeat: Infinity, ease: 'easeInOut' },
                  rotateY: { duration: 8, repeat: Infinity, ease: 'linear' }
                }}
                className="text-6xl mb-3 inline-block"
              >
                🛰️
              </motion.div>
              <h1 className="text-4xl font-black tracking-tighter uppercase italic bg-gradient-to-r from-teal-400 via-cyan-400 to-indigo-500 bg-clip-text text-transparent">
                TollPlaza AI
              </h1>
              <p className="text-slate-500 mt-1 text-[10px] font-black uppercase tracking-[0.25em]">
                Centralized Control Portal
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6 relative z-10">
              {/* Email Input */}
              <div className="space-y-2">
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest">
                  Personnel Identifier (Email)
                </label>
                <div className="relative group">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-teal-400 transition-colors">
                    📧
                  </span>
                  <input
                    type="email"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    className="w-full pl-11 pr-4 py-4 bg-slate-950/60 border border-slate-800 rounded-2xl focus:outline-none focus:border-teal-500/80 focus:shadow-[0_0_15px_rgba(20,184,166,0.15)] transition-all placeholder-slate-700 text-sm font-semibold"
                    placeholder="name@tollplaza.ai"
                    required
                  />
                </div>
              </div>

              {/* Password Input */}
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                    Security Cipher (Password)
                  </label>
                </div>
                <div className="relative group">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-teal-400 transition-colors">
                    🔑
                  </span>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    className="w-full pl-11 pr-12 py-4 bg-slate-950/60 border border-slate-800 rounded-2xl focus:outline-none focus:border-teal-500/80 focus:shadow-[0_0_15px_rgba(20,184,166,0.15)] transition-all placeholder-slate-700 text-sm font-semibold"
                    placeholder="••••••••"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white transition-colors"
                  >
                    {showPassword ? '👁️' : '🕶️'}
                  </button>
                </div>
              </div>

              {/* Remember Me and Forgot Password */}
              <div className="flex justify-between items-center text-xs">
                <label className="flex items-center gap-2 text-slate-400 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={e => setRememberMe(e.target.checked)}
                    className="rounded border-slate-800 bg-slate-950 text-teal-500 focus:ring-teal-500/50 w-4 h-4 cursor-pointer"
                  />
                  <span className="font-bold uppercase tracking-wider text-[10px]">Remember Me</span>
                </label>
                <button
                  type="button"
                  onClick={() => setIsForgotPassword(true)}
                  className="text-teal-400 hover:text-teal-300 font-bold uppercase tracking-wider text-[10px]"
                >
                  Forgot Cipher?
                </button>
              </div>

              {/* Submit Button */}
              <motion.button
                whileHover={{ 
                  scale: 1.02, 
                  boxShadow: '0 0 25px rgba(20, 184, 166, 0.45)',
                  backgroundColor: '#0d9488'
                }}
                whileTap={{ scale: 0.98 }}
                type="submit"
                disabled={loading}
                className="w-full py-4 bg-teal-500 rounded-2xl font-black text-xs uppercase tracking-widest text-slate-950 transition-all flex items-center justify-center gap-2"
              >
                {loading ? (
                  <div className="w-5 h-5 border-2 border-slate-950 border-t-transparent rounded-full animate-spin" />
                ) : (
                  <>🔑 INITIATE SYSTEM DECRYPT</>
                )}
              </motion.button>
            </form>

            <div className="mt-8 pt-6 border-t border-slate-800/40 text-center relative z-10">
              <p className="text-slate-500 text-xs font-bold uppercase tracking-wider">
                Unregistered Personnel?{' '}
                <Link to="/register" className="text-teal-400 hover:text-teal-300 font-black">
                  Create Account
                </Link>
              </p>
            </div>
          </motion.div>
        ) : (
          /* CINEMATIC SYSTEM BOOT SEQUENCE TERMINAL LOGS overlay */
          <motion.div
            key="mainframe-startup"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="w-full max-w-2xl bg-black/90 p-8 rounded-3xl border border-teal-500/40 font-mono text-teal-400 shadow-[0_0_60px_rgba(20,184,166,0.15)] relative z-10"
          >
            <div className="flex items-center gap-2 mb-6 border-b border-teal-500/20 pb-4">
              <div className="w-3.5 h-3.5 rounded-full bg-red-500/80" />
              <div className="w-3.5 h-3.5 rounded-full bg-yellow-500/80" />
              <div className="w-3.5 h-3.5 rounded-full bg-teal-500/80" />
              <span className="ml-4 text-[10px] tracking-[0.3em] text-teal-500/50 uppercase font-black">
                MAINFRAME_BOOT_SHARDS_V5.0
              </span>
            </div>
            
            <div className="space-y-3 h-72 overflow-hidden text-xs">
              {logs.map((log, i) => (
                <motion.div
                  key={i}
                  initial={{ x: -10, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  className="flex gap-4 items-center"
                >
                  <span className="text-teal-500/30">[{new Date().toLocaleTimeString()}]</span>
                  <span className="text-slate-300">{log}</span>
                </motion.div>
              ))}
              <div className="flex gap-4">
                <span className="text-teal-500/30">[{new Date().toLocaleTimeString()}]</span>
                <span className="terminal-cursor" />
              </div>
            </div>

            <div className="mt-8 bg-teal-950/40 h-2.5 rounded-full overflow-hidden border border-teal-500/10">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: '100%' }}
                transition={{ duration: 4 }}
                className="h-full bg-gradient-to-r from-teal-500 to-indigo-500"
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Forgot Password Modal Dialog */}
      <AnimatePresence>
        {isForgotPassword && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/85 backdrop-blur-md z-[100] flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              className="glass p-8 rounded-[36px] border border-teal-500/30 w-full max-w-md shadow-2xl relative text-center"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="text-4xl mb-4">🛡️</div>
              <h3 className="text-2xl font-black text-white uppercase tracking-tighter italic">
                Cipher Restoration Node
              </h3>
              <p className="text-xs text-slate-400 font-bold leading-relaxed mb-6 mt-1">
                Enter your registered personnel email below to generate a new quantum security decryption key.
              </p>

              <form onSubmit={handleForgotPassword} className="space-y-4 text-left">
                <input
                  type="email"
                  required
                  value={forgotEmail}
                  onChange={e => setForgotEmail(e.target.value)}
                  placeholder="Enter personnel email"
                  className="w-full p-4 bg-slate-950/60 border border-slate-800 rounded-2xl focus:outline-none focus:border-teal-500 outline-none text-white text-sm font-semibold"
                />

                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => setIsForgotPassword(false)}
                    className="flex-1 py-4 bg-slate-900 border border-slate-800 hover:bg-slate-800 text-slate-300 font-bold uppercase text-[10px] tracking-widest rounded-2xl transition-all"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="flex-1 py-4 bg-gradient-to-r from-teal-500 to-indigo-600 hover:from-teal-400 hover:to-indigo-500 text-slate-950 font-black uppercase text-[10px] tracking-widest rounded-2xl transition-all shadow-lg shadow-teal-500/20"
                  >
                    Send Cipher
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
