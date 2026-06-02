import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../api/axios';
import { useAuth } from './AuthContext';

const LiveSystemContext = createContext();

export const LiveSystemProvider = ({ children }) => {
  const { user } = useAuth();
  const [revenue, setRevenue] = useState(0);
  const [notifications, setNotifications] = useState([]);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [lanes, setLanes] = useState([]);
  const [activeTransactions, setActiveTransactions] = useState([]);
  const [pricing, setPricing] = useState({});
  const [isSimulationEnabled, setIsSimulationEnabled] = useState(true);
  const [systemSettings, setSystemSettings] = useState(null);

  const refreshSystemData = useCallback(async () => {
    try {
      const hasToken = !!localStorage.getItem('token');
      const promises = [
        api.get('/transactions/revenue'),
        api.get('/notifications'),
        api.get('/toll-lanes'),
        api.get('/pricing')
      ];

      if (hasToken) {
        promises.push(api.get('/settings'));
      }

      const results = await Promise.all(promises);
      const revRes = results[0];
      const notifRes = results[1];
      const laneRes = results[2];
      const pricingRes = results[3];
      const settingsRes = hasToken && results[4] ? results[4] : null;

      setRevenue(revRes.data.totalRevenue || 0);
      setNotifications(notifRes.data);
      setUnreadNotifications(notifRes.data.filter(n => !n.is_read).length);
      setLanes(laneRes.data);
      
      const pricingMap = {};
      pricingRes.data.forEach(p => {
        pricingMap[p.vehicle_type] = p.base_fee;
      });
      setPricing(pricingMap);

      if (settingsRes) {
        setSystemSettings(settingsRes.data);
      }
    } catch (err) {
      console.error('Failed to sync live system data');
    }
  }, []);

  useEffect(() => {
    refreshSystemData();
    // Simulate real-time by polling every 5 seconds
    const interval = setInterval(refreshSystemData, 5000);
    return () => clearInterval(interval);
  }, [refreshSystemData, user]);

  // Apply CSS Custom Variables based on settings
  useEffect(() => {
    if (systemSettings?.theme_accent_color) {
      const hex = systemSettings.theme_accent_color;
      document.documentElement.style.setProperty('--cyber-accent', hex);
      
      // Parse Hex to RGB to support custom transparent glows
      const match = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
      if (match) {
        const r = parseInt(match[1], 16);
        const g = parseInt(match[2], 16);
        const b = parseInt(match[3], 16);
        document.documentElement.style.setProperty('--cyber-accent-rgb', `${r}, ${g}, ${b}`);
      }
    }
  }, [systemSettings]);

  // Dynamic currency formatting helper
  const formatCurrency = useCallback((amount) => {
    const currency = systemSettings?.general_currency || 'INR';
    const symbols = {
      'INR': '₹',
      'USD': '$',
      'EUR': '€',
      'GBP': '£'
    };
    const symbol = symbols[currency] || '₹';
    return `${symbol}${amount}`;
  }, [systemSettings]);

  // Function to emit a simulated live event (e.g. vehicle passed)
  const triggerPass = async (vehicleData) => {
    try {
      // 1. Record Transaction
      const res = await api.post('/transactions', {
        vehicle_id: vehicleData.id,
        toll_lane_id: vehicleData.lane_id,
        payment_method: vehicleData.payment_method || 'fast_tag'
      });

      // 2. Add to local transactions for instant UI update
      setActiveTransactions(prev => [res.data, ...prev].slice(0, 5));

      // 3. Update total revenue immediately (optimistic update)
      setRevenue(prev => prev + parseFloat(res.data.amount));

      // 4. Refresh global state
      refreshSystemData();

      return res.data;
    } catch (err) {
      console.error('Transaction trigger failed', err);
      throw err;
    }
  };

  return (
    <LiveSystemContext.Provider value={{ 
      revenue, 
      notifications, 
      unreadNotifications, 
      lanes, 
      activeTransactions, 
      pricing,
      isSimulationEnabled,
      setIsSimulationEnabled,
      systemSettings,
      formatCurrency,
      refreshSystemData,
      triggerPass
    }}>
      {children}
    </LiveSystemContext.Provider>
  );
};

export const useLiveSystem = () => useContext(LiveSystemContext);
