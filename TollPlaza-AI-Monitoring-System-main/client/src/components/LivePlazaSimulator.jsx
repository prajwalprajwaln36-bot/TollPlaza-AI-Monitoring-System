import { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useLiveSystem } from '../contexts/LiveSystemContext';
import { toast } from 'react-hot-toast';
import api from '../api/axios';

const VEHICLE_TYPES = [
  { type: 'bike', icon: '🏍️', toll: 30 },
  { type: 'car', icon: '🚗', toll: 80 },
  { type: 'bus', icon: '🚌', toll: 150 },
  { type: 'truck', icon: '🚚', toll: 200 },
  { type: 'emergency', icon: '🚑', toll: 0 }
];

export default function LivePlazaSimulator({ lanes }) {
  const { triggerPass, isSimulationEnabled, setIsSimulationEnabled } = useLiveSystem();
  const [activeVehicles, setActiveVehicles] = useState([]);
  const [laneStates, setLaneStates] = useState({});
  const [registeredVehicles, setRegisteredVehicles] = useState([]);
  const activeVehiclesRef = useRef([]);

  // Sync ref with state
  useEffect(() => {
    activeVehiclesRef.current = activeVehicles;
  }, [activeVehicles]);

  // Fetch registered vehicles from DB
  const fetchRegisteredVehicles = useCallback(async () => {
    try {
      const res = await api.get('/vehicles');
      setRegisteredVehicles(res.data);
    } catch (err) {
      console.error('Failed to fetch registered vehicles for simulation');
    }
  }, []);

  useEffect(() => {
    fetchRegisteredVehicles();
    const interval = setInterval(fetchRegisteredVehicles, 30000); // Refresh every 30s
    return () => clearInterval(interval);
  }, [fetchRegisteredVehicles]);

  // Initialize lane states
  useEffect(() => {
    setLaneStates(prev => {
      const next = { ...prev };
      lanes.forEach(l => {
        if (!next[l.id]) {
          next[l.id] = { status: 'LIVE', message: 'Ready', barrier: false, activeVehicle: null };
        }
      });
      return next;
    });
  }, [lanes]);

  // Spawn Logic - Uses REAL registered vehicles
  useEffect(() => {
    if (!isSimulationEnabled || lanes.length === 0) return;

    const spawnInterval = setInterval(() => {
      const openLanes = lanes.filter(l => l.status === 'open');
      if (openLanes.length === 0) return;

      const lane = openLanes[Math.floor(Math.random() * openLanes.length)];
      
      // Check if lane is already busy
      const isBusy = activeVehiclesRef.current.some(v => v.laneId === lane.id && v.progress < 40);
      if (isBusy) return;

      let vehicleData;
      
      if (registeredVehicles.length > 0) {
        // Use a random registered vehicle
        const regV = registeredVehicles[Math.floor(Math.random() * registeredVehicles.length)];
        const typeInfo = VEHICLE_TYPES.find(t => t.type === regV.vehicle_type) || VEHICLE_TYPES[1];
        
        vehicleData = {
          id: Math.random().toString(36).substr(2, 9),
          realId: regV.id, // The actual DB ID
          plate: regV.vehicle_number,
          type: regV.vehicle_type,
          icon: typeInfo.icon,
          speed: 1.0, // Standardized speed for smoother flow
          toll: typeInfo.toll,
          isEmergency: regV.is_emergency
        };
      } else {
        // Fallback to auto-onboard candidates if DB is empty
        // But user said ONLY registered, so maybe we show a warning instead?
        // Let's add a few "Demo" vehicles that we know exist or will be onboarded
        return; 
      }

      const newVehicle = {
        ...vehicleData,
        laneId: lane.id,
        laneNumber: lane.lane_number,
        progress: 0,
        state: 'approaching',
        isProcessing: false
      };

      setActiveVehicles(prev => [...prev, newVehicle]);
    }, 4000);

    return () => clearInterval(spawnInterval);
  }, [isSimulationEnabled, lanes, registeredVehicles]);

  // Animation Loop
  useEffect(() => {
    if (!isSimulationEnabled) return;

    const animationInterval = setInterval(() => {
      setActiveVehicles(prev => {
        return prev.map(v => {
          if (v.state === 'approaching') {
            const nextProgress = v.progress + v.speed;
            if (nextProgress >= 45) return { ...v, progress: 45, state: 'verifying' };
            return { ...v, progress: nextProgress };
          }
          if (v.state === 'passing') {
            const nextProgress = v.progress + v.speed * 2.5;
            if (nextProgress >= 110) return { ...v, progress: 110, state: 'cleared' };
            return { ...v, progress: nextProgress };
          }
          return v;
        }).filter(v => v.state !== 'cleared');
      });
    }, 50);

    return () => clearInterval(animationInterval);
  }, [isSimulationEnabled]);

  // Processing Watcher
  useEffect(() => {
    if (!isSimulationEnabled) return;

    const processingInterval = setInterval(() => {
      activeVehiclesRef.current.forEach(v => {
        if (v.state === 'verifying' && !v.isProcessing) {
          setActiveVehicles(prev => prev.map(veh => veh.id === v.id ? { ...veh, isProcessing: true } : veh));
          handleVerification(v);
        }
      });
    }, 1000);

    return () => clearInterval(processingInterval);
  }, [isSimulationEnabled]);

  const handleVerification = async (vehicle) => {
    setLaneStates(prev => ({
      ...prev,
      [vehicle.laneId]: { 
        ...prev[vehicle.laneId], 
        status: 'PROCESSING', 
        message: 'FastTag Sync...',
        activeVehicle: vehicle
      }
    }));

    await new Promise(r => setTimeout(r, 1500));
    
    setLaneStates(prev => ({
      ...prev,
      [vehicle.laneId]: { ...prev[vehicle.laneId], message: 'Validating Wallet...' }
    }));

    await new Promise(r => setTimeout(r, 1000));

    try {
      const res = await triggerPass({
        id: vehicle.realId || vehicle.plate, // Use real ID for precision
        lane_id: vehicle.laneId,
        payment_method: vehicle.isEmergency ? 'auto_pass' : 'fast_tag'
      });

      setLaneStates(prev => ({
        ...prev,
        [vehicle.laneId]: { 
          ...prev[vehicle.laneId], 
          status: 'VERIFIED', 
          message: vehicle.isEmergency ? 'EMERGENCY CLEARED' : 'Payment Approved',
          barrier: true
        }
      }));

      setActiveVehicles(prev => prev.map(veh => veh.id === vehicle.id ? { ...veh, state: 'passing' } : veh));

      setTimeout(() => {
        setLaneStates(prev => ({ 
          ...prev, 
          [vehicle.laneId]: { status: 'LIVE', message: 'Ready', barrier: false, activeVehicle: null } 
        }));
      }, 4000);

    } catch (err) {
      const errMsg = err.response?.data?.message || 'Authentication Failed';
      const isLowBalance = err.response?.status === 402;
      const isBlacklisted = err.response?.status === 403;

      setLaneStates(prev => ({
        ...prev,
        [vehicle.laneId]: { 
          ...prev[vehicle.laneId], 
          status: 'REJECTED', 
          message: isLowBalance ? 'Low Balance' : isBlacklisted ? 'Blacklisted' : 'Auth Failed',
          barrier: false
        }
      }));

      // Single notification per failure to avoid spam
      if (isLowBalance) {
        toast.error(`Low Balance: ${vehicle.plate}`, { id: `bal-${vehicle.plate}` });
      } else {
        toast.error(`${errMsg}: ${vehicle.plate}`, { id: `err-${vehicle.plate}` });
      }
      
      // Clear vehicle after a while
      setTimeout(() => {
        setActiveVehicles(prev => prev.filter(veh => veh.id !== vehicle.id));
        setLaneStates(prev => ({ ...prev, [vehicle.laneId]: { status: 'LIVE', message: 'Ready', activeVehicle: null, barrier: false } }));
      }, 3500);
    }
  };

  return (
    <div className="mt-12 space-y-6">
      <div className="flex justify-between items-end">
        <div>
          <h2 className="text-2xl font-black text-white uppercase italic tracking-tighter">Autonomous Traffic Flow</h2>
          <p className="text-[10px] text-slate-500 font-bold uppercase tracking-[0.3em]">
            Mode: {registeredVehicles.length > 0 ? 'Production Sync' : 'Waiting for Data'}
          </p>
        </div>
        <div className="flex items-center gap-4">
           {registeredVehicles.length === 0 && (
             <motion.button 
               whileHover={{ scale: 1.05 }}
               whileTap={{ scale: 0.95 }}
               onClick={async () => {
                 try {
                   await api.post('/vehicles', {
                     vehicle_number: 'KA01AB1234',
                     vehicle_type: 'car',
                     owner_name: 'Demo Driver',
                     phone_number: '9876543210',
                     initial_balance: 500
                   });
                   await api.post('/vehicles', {
                     vehicle_number: 'KA05CD5678',
                     vehicle_type: 'truck',
                     owner_name: 'Logistics Pro',
                     phone_number: '9876543211',
                     initial_balance: 1500
                   });
                   await api.post('/vehicles', {
                     vehicle_number: 'KA09EM911',
                     vehicle_type: 'emergency',
                     owner_name: 'Health Service',
                     phone_number: '108',
                     is_emergency: true
                   });
                   toast.success('Simulation data seeded! Starting engine...');
                   fetchRegisteredVehicles();
                   setIsSimulationEnabled(true);
                 } catch (err) {
                   toast.error('Failed to seed data');
                 }
               }}
               className="text-[10px] text-blue-400 font-black uppercase tracking-widest bg-blue-400/10 px-4 py-2 rounded-xl border border-blue-400/20 hover:bg-blue-400/20 transition-all"
             >
               ⚡ Seed Demo Data
             </motion.button>
           )}
           <div 
            onClick={() => setIsSimulationEnabled(!isSimulationEnabled)}
            className="flex items-center gap-3 glass px-4 py-2 rounded-xl cursor-pointer hover:bg-white/5 transition-all"
          >
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Simulation</span>
            <div className={`w-10 h-5 rounded-full p-1 border transition-all ${isSimulationEnabled ? 'bg-green-500/20 border-green-500/30' : 'bg-slate-800 border-slate-700'}`}>
              <motion.div 
                animate={{ x: isSimulationEnabled ? 20 : 0 }}
                className={`w-3 h-3 rounded-full shadow-lg ${isSimulationEnabled ? 'bg-green-500' : 'bg-slate-600'}`} 
              />
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {lanes.map(lane => (
          <LaneCard 
            key={lane.id} 
            lane={lane} 
            state={laneStates[lane.id] || { status: 'OFFLINE', message: 'Syncing...' }} 
            vehicles={activeVehicles.filter(v => v.laneId === lane.id)}
          />
        ))}
      </div>
    </div>
  );
}

function LaneCard({ lane, state, vehicles }) {
  const getStatusColor = () => {
    switch(state.status) {
      case 'VERIFIED': return 'text-green-400 bg-green-400/10 border-green-400/20';
      case 'PROCESSING': return 'text-blue-400 bg-blue-400/10 border-blue-400/20';
      case 'REJECTED': return 'text-red-400 bg-red-400/10 border-red-400/20';
      default: return 'text-slate-400 bg-slate-400/10 border-white/5';
    }
  };

  return (
    <div className={`lane-card-premium p-1 rounded-[32px] overflow-hidden group transition-all duration-500 ${state.status === 'REJECTED' ? 'shadow-[0_0_30px_rgba(239,68,68,0.2)]' : ''}`}>
      <div className="bg-slate-900/40 p-5 rounded-[31px] space-y-4">
        <div className="flex justify-between items-center">
          <div>
            <h4 className="text-xs font-black text-white uppercase tracking-widest">Lane {lane.lane_number}</h4>
            <span className={`text-[8px] px-2 py-0.5 rounded border uppercase font-bold tracking-widest mt-1 inline-block ${getStatusColor()}`}>
              {state.status}
            </span>
          </div>
          <div className="text-right">
            <p className="text-[9px] font-mono font-bold text-slate-400">{state.activeVehicle?.plate || 'IDLE'}</p>
            <p className="text-[8px] text-slate-600 font-bold uppercase">{state.activeVehicle?.type || 'Searching'}</p>
          </div>
        </div>

        <div className="relative aspect-[3/4] bg-slate-950 rounded-2xl border border-white/5 overflow-hidden">
          <div className="absolute inset-0 cyber-grid opacity-10" />
          <div className="absolute inset-y-8 inset-x-0 bg-slate-900 border-y border-white/5 shadow-inner">
             <div className="absolute inset-0 path-animate opacity-20" style={{ backgroundImage: 'linear-gradient(to right, #fff 50%, transparent 50%)', backgroundSize: '30px 2px', backgroundPosition: 'center' }} />
          </div>

          <div className="absolute top-0 bottom-0 right-0 w-24 flex flex-col justify-center items-center px-2 z-40">
             <div className="w-16 h-20 glass-premium rounded-xl border border-white/10 relative mb-2">
                <div className="absolute top-2 left-2 w-1.5 h-1.5 bg-blue-500 rounded-full animate-pulse" />
                <div className="absolute bottom-2 left-1/2 -translate-x-1/2 w-10 h-8 bg-black/40 rounded border border-white/5" />
             </div>
             <div className="flex gap-4 items-center">
                <div className="w-5 h-12 bg-black/60 rounded-full border border-white/10 flex flex-col items-center justify-around p-1">
                   <div className={`w-2.5 h-2.5 rounded-full transition-all ${state.barrier ? 'bg-slate-800' : 'bg-red-500 shadow-[0_0_10px_#ef4444]'}`} />
                   <div className={`w-2.5 h-2.5 rounded-full transition-all ${state.barrier ? 'bg-green-500 shadow-[0_0_10px_#22c55e]' : 'bg-slate-800'}`} />
                </div>
                <div className={`text-lg transition-all ${state.status === 'PROCESSING' ? 'text-blue-400 neon-glow' : 'text-slate-700'}`}>👁️</div>
             </div>
          </div>

          <div className="absolute top-0 bottom-0 right-[88px] w-2 z-30 flex items-center">
             <motion.div 
               animate={{ rotate: state.barrier ? -90 : 0 }}
               className="h-24 w-1.5 bg-gradient-to-b from-red-600 via-white to-red-600 rounded-full shadow-[5px_0_15px_rgba(0,0,0,0.5)] origin-bottom border border-white/10"
             />
          </div>

          <AnimatePresence>
            {vehicles.map(v => (
              <motion.div
                key={v.id}
                initial={{ left: '-20%', opacity: 0 }}
                animate={{ left: `${v.progress}%`, opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ type: 'linear', duration: 0.05 }}
                className="absolute top-1/2 -translate-y-1/2 z-20 flex flex-col items-center"
              >
                 <div className="text-4xl filter drop-shadow-[10px_0_10px_rgba(0,0,0,0.5)]" style={{ transform: 'scaleX(-1)' }}>
                    {v.icon}
                 </div>
                 <div className="mt-1 glass px-1.5 py-0.5 rounded text-[6px] font-mono font-bold text-white/40 uppercase">
                    {v.plate}
                 </div>
              </motion.div>
            ))}
          </AnimatePresence>

          <AnimatePresence>
            {state.status === 'PROCESSING' && (
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 pointer-events-none z-40 bg-blue-500/5 backdrop-blur-[1px]"
              >
                 <div className="absolute inset-0 scanning-line" />
                 <div className="absolute top-1/2 right-12 -translate-y-1/2 flex flex-col items-center">
                    <div className="w-12 h-12 border border-blue-500/50 rounded-full animate-ping mb-2" />
                    <span className="text-[6px] font-black text-blue-400 uppercase tracking-[0.2em] animate-pulse">Neural Scan</span>
                 </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="space-y-3">
           <div className={`p-3 rounded-xl border transition-all ${getStatusColor()}`}>
              <div className="flex items-center gap-2 mb-1">
                 <span className="text-xs">{state.status === 'REJECTED' ? '❌' : state.status === 'VERIFIED' ? '✅' : '🔍'}</span>
                 <span className="text-[10px] font-black uppercase italic tracking-tighter">{state.message}</span>
              </div>
              {state.status === 'VERIFIED' && (
                <div className="flex justify-between items-baseline">
                   <p className="text-[8px] opacity-70 font-bold uppercase">Toll Deducted</p>
                   <p className="text-sm font-black italic">₹{state.activeVehicle?.toll || 0}</p>
                </div>
              )}
           </div>
           <div className="flex justify-between items-center text-[8px] font-bold text-slate-500 uppercase tracking-widest px-1">
              <span className="flex items-center gap-1">
                <span className={`w-1.5 h-1.5 rounded-full ${lane.status === 'open' ? 'bg-green-500' : 'bg-red-500'}`} />
                {lane.status}
              </span>
              <span>Node: {lane.lane_number}</span>
           </div>
        </div>
      </div>
    </div>
  );
}
