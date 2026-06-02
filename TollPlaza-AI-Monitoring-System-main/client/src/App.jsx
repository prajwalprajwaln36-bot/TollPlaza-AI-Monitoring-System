import { Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { useAuth } from './contexts/AuthContext'
import { useTheme } from './contexts/ThemeContext'
import Landing from './pages/Landing'
import Login from './pages/Login'
import Register from './pages/Register'
import Dashboard from './pages/Dashboard'
import AdminDashboard from './pages/AdminDashboard'
import OperatorDashboard from './pages/OperatorDashboard'
import Vehicles from './pages/Vehicles'
import Payments from './pages/Payments'
import Lanes from './pages/Lanes'
import Alerts from './pages/Alerts'
import ANPRPage from './pages/ANPRPage'
import CCTVMonitor from './pages/CCTVMonitor'
import TrafficPrediction from './pages/TrafficPrediction'
import QRPasses from './pages/QRPasses'
import Wallet from './pages/Wallet'
import TransactionHistory from './pages/TransactionHistory'
import Settings from './pages/Settings'
import TollTerminal from './pages/TollTerminal'
import Security from './pages/Security'
import Passes from './pages/Passes'
import Bans from './pages/Bans'
import VehicleEntry from './pages/VehicleEntry'

import Sidebar from './components/Sidebar'
import LoadingScreen from './components/LoadingScreen'
import NotificationPanel from './components/NotificationPanel'
import VoiceAssistant from './components/VoiceAssistant'
import AIChatbot from './components/AIChatbot'

const PrivateRoute = ({ children }) => {
  const { user, loading } = useAuth()
  if (loading) return <LoadingScreen />
  if (!user) return <Navigate to="/login" replace />
  return children
}

const RoleRoute = ({ children, allowedRoles }) => {
  const { user, loading } = useAuth()
  if (loading) return <LoadingScreen />
  if (!user) return <Navigate to="/login" replace />
  
  const role = user.role ? user.role.toUpperCase() : ''
  if (!allowedRoles.includes(role)) {
    // If not authorized, redirect to their home page
    switch (role) {
      case 'ADMIN': return <Navigate to="/admin/dashboard" replace />
      case 'OPERATOR': return <Navigate to="/operator/dashboard" replace />
      case 'SECURITY': return <Navigate to="/security" replace />
      case 'ACCOUNTANT': return <Navigate to="/payments" replace />
      case 'USER':
      default: return <Navigate to="/wallet" replace />
    }
  }
  return children
}

const AdminRoute = ({ children }) => (
  <RoleRoute allowedRoles={['ADMIN']}>{children}</RoleRoute>
)

const OperatorRoute = ({ children }) => (
  <RoleRoute allowedRoles={['OPERATOR']}>{children}</RoleRoute>
)

const SecurityRoute = ({ children }) => (
  <RoleRoute allowedRoles={['SECURITY', 'ADMIN']}>{children}</RoleRoute>
)

const AccountantRoute = ({ children }) => (
  <RoleRoute allowedRoles={['ACCOUNTANT', 'ADMIN']}>{children}</RoleRoute>
)

function App() {
  const { user } = useAuth()
  const { theme } = useTheme()
  const location = useLocation()

  const getHomeRedirect = () => {
    if (!user) return <Landing />
    const role = user.role ? user.role.toUpperCase() : ''
    switch (role) {
      case 'ADMIN': return <Navigate to="/admin/dashboard" replace />
      case 'OPERATOR': return <Navigate to="/operator/dashboard" replace />
      case 'SECURITY': return <Navigate to="/security" replace />
      case 'ACCOUNTANT': return <Navigate to="/payments" replace />
      case 'USER':
      default: return <Navigate to="/wallet" replace />
    }
  }

  const getLoginRedirect = (component) => {
    if (!user) return component
    const role = user.role ? user.role.toUpperCase() : ''
    switch (role) {
      case 'ADMIN': return <Navigate to="/admin/dashboard" replace />
      case 'OPERATOR': return <Navigate to="/operator/dashboard" replace />
      case 'SECURITY': return <Navigate to="/security" replace />
      case 'ACCOUNTANT': return <Navigate to="/payments" replace />
      case 'USER':
      default: return <Navigate to="/wallet" replace />
    }
  }

  return (
    <div className={`min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 transition-colors duration-300 ${theme === 'dark' ? 'dark' : 'light'}`}>
      {user && <Sidebar />}
      {user && <NotificationPanel />}
      {user && <VoiceAssistant />}
      {user && <AIChatbot />}
      <div className={user ? "ml-64 p-8 responsive-padding" : "p-0"}>
        <Routes location={location}>
          <Route path="/" element={getHomeRedirect()} />
          <Route path="/login" element={getLoginRedirect(<Login />)} />
          <Route path="/register" element={getLoginRedirect(<Register />)} />
          
          {/* Admin / Multi-Role Shared Admin Routes */}
          <Route path="/admin/dashboard" element={<AdminRoute><AdminDashboard /></AdminRoute>} />
          <Route path="/terminal" element={<AdminRoute><TollTerminal /></AdminRoute>} />
          <Route path="/dashboard" element={<AdminRoute><Dashboard /></AdminRoute>} />
          <Route path="/vehicles" element={<AdminRoute><Vehicles /></AdminRoute>} />
          <Route path="/payments" element={<AccountantRoute><Payments /></AccountantRoute>} />
          <Route path="/lanes" element={<AdminRoute><Lanes /></AdminRoute>} />
          
          {/* Security Focused Routes */}
          <Route path="/alerts" element={<SecurityRoute><Alerts /></SecurityRoute>} />
          <Route path="/anpr" element={<SecurityRoute><ANPRPage /></SecurityRoute>} />
          <Route path="/cctv" element={<SecurityRoute><CCTVMonitor /></SecurityRoute>} />
          <Route path="/security" element={<SecurityRoute><Security /></SecurityRoute>} />
          <Route path="/bans" element={<SecurityRoute><Bans /></SecurityRoute>} />
          <Route path="/vehicle-entries" element={<SecurityRoute><VehicleEntry /></SecurityRoute>} />

          {/* Finance Focused Routes */}
          <Route path="/passes" element={<AccountantRoute><Passes /></AccountantRoute>} />

          {/* Operator Routes */}
          <Route path="/operator/dashboard" element={<OperatorRoute><OperatorDashboard /></OperatorRoute>} />

          {/* Shared / Private Routes */}
          <Route path="/traffic" element={<PrivateRoute><TrafficPrediction /></PrivateRoute>} />
          <Route path="/qr-pass" element={<PrivateRoute><QRPasses /></PrivateRoute>} />
          <Route path="/wallet" element={<PrivateRoute><Wallet /></PrivateRoute>} />
          <Route path="/history" element={<PrivateRoute><TransactionHistory /></PrivateRoute>} />
          <Route path="/settings" element={<PrivateRoute><Settings /></PrivateRoute>} />

        </Routes>
      </div>
    </div>
  )
}

export default App
