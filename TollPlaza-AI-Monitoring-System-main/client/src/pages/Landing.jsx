import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'

export default function Landing() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 overflow-hidden relative">
      {/* Animated grid background */}
      <div className="absolute inset-0 cyber-grid" />

      {/* Glowing orbs */}
      <motion.div
        animate={{
          scale: [1, 1.2, 1],
          opacity: [0.3, 0.5, 0.3]
        }}
        transition={{ duration: 4, repeat: Infinity }}
        className="absolute top-20 left-20 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl"
      />
      <motion.div
        animate={{
          scale: [1.2, 1, 1.2],
          opacity: [0.2, 0.4, 0.2]
        }}
        transition={{ duration: 5, repeat: Infinity }}
        className="absolute bottom-20 right-20 w-96 h-96 bg-purple-500/10 rounded-full blur-3xl"
      />

      {/* FIXED: Vehicles now move LEFT TO RIGHT and FACE RIGHT */}
      <div className="absolute bottom-32 w-full overflow-hidden pointer-events-none">
        <motion.div
          animate={{ left: ['-100%', '150%'] }}
          transition={{ duration: 25, repeat: Infinity, ease: 'linear' }}
          className="flex gap-20 text-6xl opacity-10 whitespace-nowrap"
        >
          {['🚗', '🚚', '🏍️', '🚌', '🚛', '🚗', '🏍️', '🚌', '🚚', '🚛'].map((v, i) => (
             <div key={i} style={{ transform: 'scaleX(-1)' }}>{v}</div>
          ))}
        </motion.div>
      </div>

      <div className="absolute top-40 w-full overflow-hidden pointer-events-none">
        <motion.div
          animate={{ left: ['-100%', '150%'] }}
          transition={{ duration: 35, repeat: Infinity, ease: 'linear' }}
          className="flex gap-16 text-4xl opacity-5 whitespace-nowrap"
        >
          {['🏍️', '🚗', '🚙', '🚚', '🚌', '🚛', '🚕', '🏍️', '🚗', '🚙'].map((v, i) => (
             <div key={i} style={{ transform: 'scaleX(-1)' }}>{v}</div>
          ))}
        </motion.div>
      </div>

      <div className="absolute bottom-48 w-full overflow-hidden pointer-events-none">
        <motion.div
          animate={{ left: ['-100%', '150%'] }}
          transition={{ duration: 15, repeat: Infinity, ease: 'linear' }}
          className="flex gap-24 text-5xl opacity-8 whitespace-nowrap"
        >
          {['🚙', '🚗', '🚙', '🚗'].map((v, i) => (
             <div key={i} style={{ transform: 'scaleX(-1)' }}>{v}</div>
          ))}
        </motion.div>
      </div>

      {/* Hero section */}
      <div className="relative z-10 flex flex-col items-center justify-center min-h-screen px-4 text-center">
        <motion.div
          initial={{ opacity: 0, scale: 0.5 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.8 }}
        >
          <motion.h1
            initial={{ opacity: 0, y: -50 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            className="text-6xl md:text-8xl font-bold mb-2"
          >
            <motion.span
              className="gradient-text"
              animate={{ backgroundPosition: ['0% 50%', '100% 50%', '0% 50%'] }}
              transition={{ duration: 5, repeat: Infinity }}
              style={{ backgroundSize: '200% 200%' }}
            >
              TollPlaza
            </motion.span>
            <br />
            <motion.span
              className="text-white"
              animate={{ opacity: [1, 0.7, 1] }}
              transition={{ duration: 2, repeat: Infinity }}
            >
              AI
            </motion.span>
          </motion.h1>
        </motion.div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="relative"
        >
          <p className="text-xl md:text-2xl text-slate-300 mb-4 max-w-2xl">
            Next-generation intelligent toll management system with{' '}
            <span className="text-blue-400 font-semibold">real-time monitoring</span>,{' '}
            <span className="text-purple-400 font-semibold">AI-powered analytics</span>, and{' '}
            <span className="text-green-400 font-semibold">seamless automation</span>.
          </p>

          {/* Animated underline */}
          <motion.div
            className="h-1 bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500 mx-auto rounded-full"
            initial={{ width: 0 }}
            animate={{ width: '100%' }}
            transition={{ duration: 1.5, delay: 0.8 }}
          />
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 50 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.8 }}
          className="flex gap-6 mt-12"
        >
          <motion.div whileHover={{ scale: 1.05, y: -4 }} whileTap={{ scale: 0.95 }}>
            <Link
              to="/login"
              className="inline-block px-10 py-4 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 rounded-xl text-lg font-semibold transition-all duration-300 shadow-lg shadow-blue-500/25"
            >
              🔐 Login
            </Link>
          </motion.div>

          <motion.div whileHover={{ scale: 1.05, y: -4 }} whileTap={{ scale: 0.95 }}>
            <Link
              to="/register"
              className="inline-block px-10 py-4 glass hover:bg-slate-800/50 rounded-xl text-lg font-semibold transition-all duration-300"
            >
              ✨ Register
            </Link>
          </motion.div>
        </motion.div>

        {/* Floating stats */}
        <motion.div
          initial={{ opacity: 0, y: 100 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1.2 }}
          className="mt-24 grid grid-cols-3 gap-8 max-w-4xl w-full"
        >
          {[
            { label: 'Lanes Monitored', value: '4', icon: '🛣️', color: 'from-blue-500 to-cyan-500' },
            { label: 'Vehicles/Hour', value: '500+', icon: '🚗', color: 'from-purple-500 to-pink-500' },
            { label: 'AI Cameras', value: '7', icon: '📹', color: 'from-green-500 to-emerald-500' }
          ].map((stat, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 1.4 + i * 0.1 }}
              whileHover={{ scale: 1.05, y: -8 }}
              className="glass-premium p-6 rounded-2xl relative overflow-hidden"
            >
              <div className={`absolute inset-0 bg-gradient-to-br ${stat.color} opacity-5`} />
              <div className="relative z-10">
                <div className="text-4xl mb-2">{stat.icon}</div>
                <motion.div
                  className="text-4xl font-bold text-white"
                  animate={{ scale: [1, 1.05, 1] }}
                  transition={{ duration: 2, repeat: Infinity, delay: i * 0.5 }}
                >
                  {stat.value}
                </motion.div>
                <div className="text-sm text-slate-400 mt-1">{stat.label}</div>
              </div>
            </motion.div>
          ))}
        </motion.div>

        {/* Scroll indicator */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 2 }}
          className="absolute bottom-8 left-1/2 -translate-x-1/2"
        >
          <motion.div
            animate={{ y: [0, 10, 0] }}
            transition={{ duration: 1.5, repeat: Infinity }}
            className="text-slate-500 text-sm"
          >
            ↓ Explore
          </motion.div>
        </motion.div>
      </div>
    </div>
  )
}
