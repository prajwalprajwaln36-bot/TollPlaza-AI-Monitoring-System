import { createContext, useContext, useState, useEffect } from 'react'
import api from '../api/axios'

const AuthContext = createContext()

const getInitialUser = () => {
  try {
    const stored = localStorage.getItem('user')
    if (!stored || stored === 'undefined') return null
    return JSON.parse(stored)
  } catch {
    localStorage.removeItem('user')
    localStorage.removeItem('token')
    return null
  }
}

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(getInitialUser)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const verifySession = async () => {
      const token = localStorage.getItem('token')
      if (token) {
        try {
          const res = await api.get('/auth/profile')
          setUser(res.data.user)
          localStorage.setItem('user', JSON.stringify(res.data.user))
        } catch (err) {
          console.error('Session auto-validation failed:', err)
          localStorage.removeItem('token')
          localStorage.removeItem('user')
          setUser(null)
        }
      } else {
        setUser(null)
      }
      setLoading(false)
    }
    
    verifySession()
  }, [])

  useEffect(() => {
    const handleUnauthorized = () => {
      setUser(null)
      setLoading(false)
    }
    window.addEventListener('auth:unauthorized', handleUnauthorized)
    return () => window.removeEventListener('auth:unauthorized', handleUnauthorized)
  }, [])

  const login = async (email, password) => {
    setLoading(true)
    try {
      const res = await api.post('/auth/login', { email, password })
      localStorage.setItem('token', res.data.token)
      localStorage.setItem('user', JSON.stringify(res.data.user))
      setUser(res.data.user)
      return res.data
    } finally {
      setLoading(false)
    }
  }

  const register = async (name, email, password, role, phone) => {
    setLoading(true)
    try {
      return await api.post('/auth/register', { name, email, password, role, phone })
    } finally {
      setLoading(false)
    }
  }

  const logout = async () => {
    setLoading(true)
    try {
      await api.post('/auth/logout')
    } catch (err) {
      console.error('Failed to notify backend of logout:', err)
    } finally {
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      setUser(null)
      setLoading(false)
    }
  }

  return (
    <AuthContext.Provider value={{ user, login, register, logout, loading }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
