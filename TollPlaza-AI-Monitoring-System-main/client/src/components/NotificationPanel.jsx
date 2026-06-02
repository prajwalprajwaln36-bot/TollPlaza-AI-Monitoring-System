import { useState, useEffect } from 'react'
import { useNotification } from '../contexts/NotificationContext'
import { motion, AnimatePresence } from 'framer-motion'

export default function NotificationPanel() {
  const [isOpen, setIsOpen] = useState(false)
  const { notifications, unreadCount, markAsRead } = useNotification()

  return (
    <>
      {/* Notification Bell */}
      <motion.button
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.95 }}
        onClick={() => setIsOpen(!isOpen)}
        className="fixed top-4 right-4 z-50 p-3 glass rounded-full shadow-lg"
      >
        <span className="text-2xl">🔔</span>
        {unreadCount > 0 && (
          <motion.span
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            className="absolute -top-1 -right-1 bg-red-500 text-white text-xs w-5 h-5 rounded-full flex items-center justify-center"
          >
            {unreadCount}
          </motion.span>
        )}
      </motion.button>

      {/* Notification Panel */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, x: -300 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -300 }}
            className="fixed top-16 right-4 w-96 glass rounded-2xl shadow-2xl z-40 max-h-96 overflow-y-auto"
          >
            <div className="p-4 border-b border-slate-700">
              <h3 className="text-lg font-bold">Notifications</h3>
            </div>
            <div className="divide-y divide-slate-700/50">
              {notifications.length === 0 ? (
                <p className="p-4 text-slate-400 text-center">No notifications</p>
              ) : (
                notifications.map((notif) => (
                  <motion.div
                    key={notif.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className={`p-4 hover:bg-slate-800/30 cursor-pointer ${!notif.is_read ? (notif.type === 'danger' ? 'border-l-4 border-red-500 bg-red-500/5' : 'border-l-4 border-blue-500') : ''}`}

                    onClick={() => markAsRead(notif.id)}
                  >
                    <div className="flex items-start gap-3">
                      <span className="text-xl">
                        {notif.type === 'warning' ? '⚠️' : 
                         notif.type === 'danger' ? '🛡️' :
                         notif.type === 'error' ? '❌' : 
                         notif.type === 'success' ? '✅' : 'ℹ️'}
                      </span>

                      <div className="flex-1">
                        <h4 className="font-semibold text-sm">{notif.title}</h4>
                        <p className="text-xs text-slate-400 mt-1">{notif.message}</p>
                        <p className="text-xs text-slate-500 mt-2">
                          {new Date(notif.created_at).toLocaleTimeString()}
                        </p>
                      </div>
                    </div>
                  </motion.div>
                ))
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
