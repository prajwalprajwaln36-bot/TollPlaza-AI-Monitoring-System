import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import api from '../api/axios'
import { useAuth } from './AuthContext'

const NotificationContext = createContext()

export const NotificationProvider = ({ children }) => {
  const [notifications, setNotifications] = useState([])
  const [unreadCount, setUnreadCount] = useState(0)
  const { user } = useAuth()

  const fetchNotifications = useCallback(async () => {
    if (!user) return
    try {
      const res = await api.get('/notifications')
      setNotifications(res.data)
      setUnreadCount(res.data.filter(n => !n.is_read).length)
    } catch (err) {
      console.error('Failed to fetch notifications', err)
    }
  }, [user])

  useEffect(() => {
    if (!user) {
      setNotifications([])
      setUnreadCount(0)
      return
    }
    fetchNotifications()
    // Rapid polling for 'real-world' feel
    const interval = setInterval(fetchNotifications, 5000)
    return () => clearInterval(interval)
  }, [user, fetchNotifications])

  // Sound effect simulation for new alerts
  useEffect(() => {
    if (notifications.length > 0 && !notifications[0].is_read) {
       // Only trigger for the newest if it's unread
       const newest = notifications[0];
       const lastNotified = localStorage.getItem('last_notif_id');
       if (lastNotified !== String(newest.id)) {
          localStorage.setItem('last_notif_id', newest.id);
          // Simulation: Play sound
          console.log(`🔊 [NEURAL_ALERT]: ${newest.title}`);
       }
    }
  }, [notifications]);

  const markAsRead = async (id) => {
    try {
      await api.put(`/notifications/${id}/read`)
      fetchNotifications()
    } catch (err) {
      console.error('Failed to mark as read', err)
    }
  }

  return (
    <NotificationContext.Provider value={{ notifications, unreadCount, fetchNotifications, markAsRead }}>
      {children}
    </NotificationContext.Provider>
  )
}

export const useNotification = () => useContext(NotificationContext)
