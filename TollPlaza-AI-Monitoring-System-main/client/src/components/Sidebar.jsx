import { Link, useLocation } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { useNotification } from '../contexts/NotificationContext'
import { useTheme } from '../contexts/ThemeContext'
import { useLiveSystem } from '../contexts/LiveSystemContext'
import { motion } from 'framer-motion'

const menuItems = [
  { path: '/admin/dashboard', label: 'Dashboard', icon: '📊', adminOnly: true },
  { path: '/operator/dashboard', label: 'Operator Portal', icon: '👷', operatorOnly: true },
  { path: '/terminal', label: 'Smart Terminal', icon: '🚀', adminOnly: true },
  { path: '/vehicles', label: 'Vehicles', icon: '🚗', adminOnly: true },
  { path: '/payments', label: 'Payments', icon: '💳', adminOnly: true },
  { path: '/lanes', label: 'Toll Lanes', icon: '🛣️', adminOnly: true },
  { path: '/alerts', label: 'Alerts', icon: '⚠️', adminOnly: true },
  { path: '/anpr', label: 'ANPR AI', icon: '📸', adminOnly: true },
  { path: '/security', label: 'Security & Blocklist', icon: '🛡️', adminOnly: true },
  { path: '/passes', label: 'Toll Passes', icon: '🎟️', adminOnly: true },
  { path: '/bans', label: 'Temp Bans', icon: '🚫', adminOnly: true },
  { path: '/vehicle-entries', label: 'Vehicle Entries', icon: '🚦', adminOnly: true },
  { path: '/cctv', label: 'CCTV Monitor', icon: '📹', adminOnly: true },

  { path: '/traffic', label: 'Traffic AI', icon: '🧠' },
  { path: '/qr-pass', label: 'QR Pass', icon: '🎫' },
  { path: '/wallet', label: 'FastTag Wallet', icon: '💰' },
  { path: '/history', label: 'Command Logs', icon: '📜' },
  { path: '/settings', label: 'Settings', icon: '⚙️' },
]

export default function Sidebar() {
  const { user, logout } = useAuth()
  const { unreadCount } = useNotification()
  const { theme, toggleTheme } = useTheme()
  const { systemSettings } = useLiveSystem()
  const location = useLocation()

  const isAdmin = user?.role && user.role.toUpperCase() === 'ADMIN';
  const isOperator = user?.role && user.role.toUpperCase() === 'OPERATOR';

  const filteredItems = menuItems
    .filter(item => {
      if (item.adminOnly && !isAdmin) return false;
      if (item.operatorOnly && !isOperator) return false;
      return true;
    })
    .map(item => {
      if (item.path === '/history' && !isAdmin) {
        return { ...item, label: 'My Transactions' };
      }
      return item;
    });

  const plazaName = systemSettings?.general_plaza_name || 'TollPlaza AI';

  return (
    <motion.div
      initial={{ x: -300, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      transition={{ type: 'spring', stiffness: 100 }}
      className="fixed left-0 top-0 h-full w-64 glass border-r border-slate-700/50 z-50 flex flex-col"
    >
      {/* Header */}
      <div className="p-6 border-b border-slate-700/50">
        <motion.h1
          className="text-2xl font-bold gradient-text"
          animate={{ backgroundPosition: ['0%', '100%'] }}
          transition={{ duration: 3, repeat: Infinity, repeatType: 'reverse' }}
        >
          {plazaName}
        </motion.h1>
        <p className="text-sm text-slate-400 mt-1">
          {isAdmin ? '👑 Admin' : isOperator ? '👷 Operator' : '👤 User'} Panel
        </p>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
        {filteredItems.map((item, index) => (
          <motion.div
            key={item.path}
            initial={{ x: -50, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            transition={{ delay: index * 0.1 }}
          >
            <Link
              to={item.path}
              className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-300 group ${
                location.pathname === item.path
                  ? 'bg-gradient-to-r from-blue-600/30 to-purple-600/30 text-blue-400 border border-blue-500/30 shadow-lg shadow-blue-500/10'
                  : 'text-slate-300 hover:bg-slate-800/50 hover:text-white'
              }`}
            >
              <span className="text-xl group-hover:scale-110 transition-transform">{item.icon}</span>
              <span className="font-medium">{item.label}</span>
              {item.path === '/alerts' && unreadCount > 0 && (
                <span className="ml-auto bg-red-500 text-white text-xs px-2 py-1 rounded-full">
                  {unreadCount}
                </span>
              )}
            </Link>
          </motion.div>
        ))}
      </nav>

      {/* Bottom Actions */}
      <div className="p-4 border-t border-slate-700/50 space-y-3">
        {/* Theme Toggle */}
        <button
          onClick={toggleTheme}
          className="w-full py-2 glass rounded-lg hover:bg-slate-800/50 transition flex items-center justify-center gap-2"
        >
          {theme === 'dark' ? '☀️ Light' : '🌙 Dark'}
        </button>

        {/* User Info & Logout */}
        <div className="text-center">
          <p className="text-xs text-slate-500 mb-2">{user?.email}</p>
          <button
            onClick={logout}
            className="w-full py-2 bg-gradient-to-r from-red-500/20 to-pink-500/20 text-red-400 rounded-lg hover:from-red-500/30 hover:to-pink-500/30 transition-all duration-300"
          >
            Logout
          </button>
        </div>
      </div>
    </motion.div>
  )
}
