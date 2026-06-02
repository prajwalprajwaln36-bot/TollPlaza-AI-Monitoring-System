import { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import api from '../api/axios'
import { toast } from 'react-hot-toast'

export default function CCTVMonitor() {
  const [cameras, setCameras] = useState([])
  const [selectedCam, setSelectedCam] = useState(null)
  const [camOptions, setCamOptions] = useState({})
  const [fullscreenCam, setFullscreenCam] = useState(null)
  const [glitchTrigger, setGlitchTrigger] = useState(false)
  const [timelineVal, setTimelineVal] = useState(50)
  
  // Simulated overall status metrics
  const [globalFps, setGlobalFps] = useState(30)
  const [globalBitrate, setGlobalBitrate] = useState(4820)
  const [totalDetections, setTotalDetections] = useState(124)

  // 1. Initial Seeding / Camera Setup
  useEffect(() => {
    api.get('/cameras').then(res => {
      const dbCams = res.data;
      
      // Spec requirement: exactly 6 cameras with unique live environments
      const extraCams = [
        {
          id: 5,
          camera_id: 'CAM-05',
          location: 'VIP Lane Checkpoint',
          status: 'active',
          camera_type: 'vip',
          stream_url: null,
          last_check: new Date().toISOString()
        },
        {
          id: 6,
          camera_id: 'CAM-06',
          location: 'Emergency Express Access',
          status: 'active',
          camera_type: 'emergency',
          stream_url: null,
          last_check: new Date().toISOString()
        }
      ];
      
      const mappedCams = dbCams.map(c => {
        if (c.camera_id === 'CAM-01') return { ...c, camera_type: 'entry', location: 'North Entry Approach' };
        if (c.camera_id === 'CAM-02') return { ...c, camera_type: 'fast_tag', location: 'FastTag Lane' };
        if (c.camera_id === 'CAM-03') return { ...c, camera_type: 'heavy', location: 'Heavy Vehicle Corridor' };
        if (c.camera_id === 'CAM-04') return { ...c, camera_type: 'exit', location: 'South Exit Boundary' };
        return c;
      });

      const allCams = [...mappedCams, ...extraCams];
      setCameras(allCams)
      if (allCams.length > 0) setSelectedCam(allCams[0])
    }).catch(err => {
      console.error('Failed to load cameras', err);
    });
  }, [])

  // 2. Continuous Metric Simulation
  useEffect(() => {
    const interval = setInterval(() => {
      setGlobalFps(Math.floor(Math.random() * 3) + 29) // 29 - 31 FPS
      setGlobalBitrate(Math.floor(Math.random() * 500) + 4500) // 4500 - 5000 kbps
      setTotalDetections(prev => prev + (Math.random() > 0.7 ? 1 : 0))
    }, 2000);
    return () => clearInterval(interval);
  }, []);

  // 3. Glitch Simulation Effect
  useEffect(() => {
    const triggerGlitch = () => {
      setGlitchTrigger(true);
      setTimeout(() => setGlitchTrigger(false), 250);
      
      const nextTime = Math.floor(Math.random() * 8000) + 6000;
      setTimeout(triggerGlitch, nextTime);
    };
    
    const timeout = setTimeout(triggerGlitch, 5000);
    return () => clearTimeout(timeout);
  }, []);

  // 4. Dynamic Options Management
  const getCamOpt = (camId) => {
    const defaultOpts = {
      zoom: 1,
      weather: camId === 'CAM-04' ? 'rain' : 'sunny', // exit lane is rainy by default
      lighting: camId === 'CAM-04' ? 'night' : camId === 'CAM-03' ? 'sunset' : 'day',
      isPaused: false,
      fps: 30,
      bitrate: 4820,
      detectionCount: 18,
      congestion: camId === 'CAM-03' ? 'High' : 'Low',
      density: camId === 'CAM-03' ? 84 : 24
    };
    return camOptions[camId] || defaultOpts;
  };

  const updateCamOpt = (camId, key, value) => {
    setCamOptions(prev => ({
      ...prev,
      [camId]: {
        ...getCamOpt(camId),
        [key]: value
      }
    }));
  };

  const toggleCamera = async (cam) => {
    const newStatus = cam.status === 'active' ? 'inactive' : 'active';
    try {
      if (cam.id <= 4) {
        await api.put(`/cameras/${cam.id}/status`, { status: newStatus });
      }
      const updated = cameras.map(c => c.id === cam.id ? { ...c, status: newStatus } : c);
      setCameras(updated);
      if (selectedCam?.id === cam.id) setSelectedCam({ ...selectedCam, status: newStatus });
      toast.success(`Camera ${cam.camera_id} ${newStatus === 'active' ? 'Activated' : 'Deactivated'}`);
    } catch (err) {
      console.error('Failed to toggle camera', err);
      toast.error('Failed to change status');
    }
  };

  // 5. Snapshot Capture Simulation
  const captureSnapshot = (camId) => {
    toast.success(`Snapshot captured from ${camId} successfully!`, {
      icon: '📸',
      style: {
        background: '#0f172a',
        color: '#e2e8f0',
        border: '1px solid #14b8a6'
      }
    });
  };

  // 6. Dynamic Live Feeds Generation
  const renderSimulatedFeed = (cam, isMaximized = false) => {
    if (!cam) return null;
    const opt = getCamOpt(cam.camera_id);

    // Standing inactive screen
    if (cam.status !== 'active') {
      return (
        <div className="absolute inset-0 bg-slate-950 flex flex-col items-center justify-center relative overflow-hidden">
          <div className="absolute inset-0 static-noise opacity-15" />
          <div className="absolute inset-0 bg-[linear-gradient(rgba(18,16,16,0)_50%,_rgba(0,0,0,0.35)_50%)] bg-[size:100%_8px] pointer-events-none" />
          <span className="text-5xl mb-3 animate-pulse">📡</span>
          <span className="text-base font-black text-red-500 tracking-widest uppercase animate-pulse">Camera Link Offline</span>
          <span className="text-xs text-slate-500 font-mono mt-1">FEED UNSTABLE // TIMEOUT ON PORT 5000</span>
        </div>
      );
    }

    // Weather Visual Overlays
    const renderWeatherEffects = () => {
      if (opt.weather === 'rain') {
        return (
          <div className="absolute inset-0 pointer-events-none z-10 overflow-hidden">
            {Array.from({ length: 40 }).map((_, idx) => (
              <div
                key={idx}
                className="rain-drop"
                style={{
                  left: `${Math.random() * 100}%`,
                  top: `${Math.random() * -100}px`,
                  animationDelay: `${Math.random() * 2}s`,
                  animationDuration: `${0.4 + Math.random() * 0.4}s`,
                  opacity: 0.15 + Math.random() * 0.45
                }}
              />
            ))}
            {/* Reflective Road Effect */}
            <div className="absolute bottom-0 left-0 right-0 h-1/4 bg-blue-400/5 blur-md pointer-events-none" />
          </div>
        );
      }
      if (opt.weather === 'fog') {
        return (
          <div className="absolute inset-0 pointer-events-none z-10 bg-slate-400/20 backdrop-blur-[2px] animate-pulse" />
        );
      }
      return null;
    };

    // Lighting Presets Overlays
    const getLightingStyle = () => {
      if (opt.lighting === 'night') {
        return 'brightness(55%) contrast(110%) saturate(80%)';
      }
      if (opt.lighting === 'sunset') {
        return 'sepia(30%) saturate(140%) hue-rotate(-20deg) brightness(85%)';
      }
      return 'none';
    };

    // Glitch Overlay
    const getGlitchClass = () => {
      return glitchTrigger ? 'cctv-glitch-active' : '';
    };

    const feedStyle = {
      filter: getLightingStyle(),
      transform: `scale(${opt.zoom})`,
      transition: 'transform 0.4s ease, filter 0.5s ease',
      transformOrigin: 'center center'
    };

    // Unique Simulated Live Feeds per Spec requirements
    const type = cam.camera_type || 'entry';
    
    const renderCamView = () => {
      switch (type) {
        case 'fast_tag': // CAM-02 -> FastTag Lane
          return (
            <div className="absolute inset-0 bg-slate-900 overflow-hidden" style={feedStyle}>
              {/* RFID Green laser scan line */}
              <motion.div
                animate={{ top: ['10%', '90%', '10%'] }}
                transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
                className="absolute left-0 right-0 h-[2px] bg-green-500/50 shadow-[0_0_15px_#22c55e] z-10"
              />

              <div className="absolute inset-0 opacity-15"
                style={{ backgroundImage: 'linear-gradient(rgba(34, 197, 94, 0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(34, 197, 94, 0.1) 1px, transparent 1px)', backgroundSize: '40px 40px' }}
              />
              <div className="absolute bottom-0 left-0 right-0 h-1/4 bg-slate-950/80" />

              {/* Road Lane */}
              <div className="absolute inset-x-0 bottom-4 top-1/2 bg-slate-800/80 border-y border-white/5 relative flex items-center justify-end pr-32">
                <div className="w-4 h-24 bg-white/20 absolute left-1/3" />
                <div className="w-4 h-24 bg-white/20 absolute left-2/3" />
                
                {/* RFID Auto gate barrier barrier */}
                <motion.div 
                  initial={{ rotate: 0 }}
                  animate={{ rotate: opt.isPaused ? 0 : [0, -75, -75, 0, 0] }}
                  transition={{ duration: 6, repeat: Infinity, repeatDelay: 1, ease: 'easeInOut' }}
                  className="w-3 h-32 bg-red-500 origin-bottom rounded-t shadow-lg border-2 border-amber-400 absolute right-32 bottom-4 z-10"
                  style={{ transformOrigin: 'bottom center' }}
                />
                
                {/* RFID Terminal scanner */}
                <div className="w-6 h-12 bg-slate-700 border border-green-500/50 absolute right-24 bottom-4 rounded shadow flex items-center justify-center">
                  <div className="w-3 h-3 bg-green-500 rounded-full animate-ping" />
                </div>
              </div>

              {/* Bounding box AI tracker and Speeder vehicle */}
              <motion.div
                animate={opt.isPaused ? {} : { left: ['-25%', '130%'] }}
                transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
                className="absolute top-1/2 text-6xl flex items-center gap-2"
              >
                <div className="relative border-2 border-green-500 p-2 rounded shadow-2xl">
                  {/* Bounding Label */}
                  <span className="absolute -top-6 left-0 text-[9px] bg-green-500 text-slate-950 font-bold px-1 rounded uppercase tracking-wider font-mono">
                    PASS_APPROVED // RFID_ACTIVE
                  </span>
                  <div style={{ transform: 'scaleX(-1)' }}>⚡🚗</div>
                </div>
                <div className="bg-slate-950/80 border border-green-500/40 p-2 rounded font-mono text-[9px] text-green-400">
                  <p className="font-bold text-white">ID: TXN-RFID</p>
                  <p>SPEED: 92 KM/H</p>
                  <p>RFID: AC-7781-B2</p>
                </div>
              </motion.div>
            </div>
          );

        case 'heavy': // CAM-03 -> Heavy Vehicle Lane
          return (
            <div className="absolute inset-0 bg-stone-900 overflow-hidden" style={feedStyle}>
              {/* Dusty/Smoky industrial grid */}
              <div className="absolute inset-0 opacity-10 bg-radial-gradient" 
                style={{ backgroundImage: 'radial-gradient(circle, #f59e0b 1px, transparent 1px)', backgroundSize: '25px 25px' }}
              />
              <div className="absolute bottom-0 left-0 right-0 h-1/3 bg-stone-950/80" />

              {/* Animated industrial smoke cloud effects */}
              <motion.div 
                animate={{ opacity: [0.1, 0.25, 0.1], x: [-10, 10, -10] }}
                transition={{ duration: 5, repeat: Infinity }}
                className="absolute inset-0 pointer-events-none bg-yellow-900/10 blur-3xl z-10"
              />

              {/* Road Lane markings */}
              <div className="absolute inset-x-0 bottom-4 top-1/2 bg-stone-800 border-y-2 border-stone-700/50 flex items-center">
                <div className="w-16 h-3 bg-yellow-500/20 absolute left-1/4" />
                <div className="w-16 h-3 bg-yellow-500/20 absolute left-2/4" />
                <div className="w-16 h-3 bg-yellow-500/20 absolute left-3/4" />
              </div>

              {/* Heavy Truck 1 */}
              <motion.div
                animate={opt.isPaused ? {} : { left: ['-35%', '130%'] }}
                transition={{ duration: 11, repeat: Infinity, ease: 'linear' }}
                className="absolute top-[48%] text-6xl flex items-center gap-2"
              >
                <div className="relative border-2 border-amber-500 p-2.5 rounded">
                  <span className="absolute -top-6 left-0 text-[9px] bg-amber-500 text-slate-950 font-bold px-1 rounded uppercase tracking-wider font-mono">
                    CLASS_4 // OVERWEIGHT_SCAN
                  </span>
                  <div style={{ transform: 'scaleX(-1)' }}>🚛</div>
                </div>
                <div className="bg-slate-950/85 border border-amber-500/30 p-1.5 rounded font-mono text-[9px] text-amber-400 leading-tight">
                  <p className="font-bold text-white">CAT: HEAVY_CARRIER</p>
                  <p>SPEED: 43 KM/H</p>
                  <p>LOAD: 28.5 TONS [OK]</p>
                </div>
              </motion.div>

              {/* Heavy Bus 2 */}
              <motion.div
                animate={opt.isPaused ? {} : { left: ['-45%', '140%'] }}
                transition={{ duration: 14, repeat: Infinity, ease: 'linear', delay: 4 }}
                className="absolute top-[52%] text-6xl flex items-center gap-2"
              >
                <div className="relative border-2 border-blue-400 p-2.5 rounded">
                  <span className="absolute -top-6 left-0 text-[9px] bg-blue-400 text-slate-950 font-bold px-1 rounded uppercase tracking-wider font-mono">
                    CLASS_3 // PASSENGER_BUS
                  </span>
                  <div style={{ transform: 'scaleX(-1)' }}>🚌</div>
                </div>
                <div className="bg-slate-950/85 border border-blue-500/30 p-1.5 rounded font-mono text-[9px] text-blue-400 leading-tight">
                  <p className="font-bold text-white">CAT: TRANSIT_BUS</p>
                  <p>SPEED: 52 KM/H</p>
                  <p>ROUTE: EXPR-9</p>
                </div>
              </motion.div>
            </div>
          );

        case 'exit': // CAM-04 -> Exit Lane
          return (
            <div className="absolute inset-0 bg-slate-950 overflow-hidden" style={feedStyle}>
              {/* Rain reflections and high contrast */}
              <div className="absolute inset-0 opacity-20"
                style={{ backgroundImage: 'linear-gradient(rgba(59, 130, 246, 0.1) 2px, transparent 2px), linear-gradient(90deg, rgba(59, 130, 246, 0.1) 2px, transparent 2px)', backgroundSize: '60px 60px' }}
              />
              <div className="absolute bottom-0 left-0 right-0 h-1/3 bg-black/90 z-10" />

              {/* Reverse Road Marking going Right -> Left */}
              <div className="absolute inset-x-0 bottom-4 top-1/2 bg-slate-900 border-y border-white/5 flex items-center justify-start pl-32">
                <div className="w-12 h-2 bg-slate-700 absolute right-1/4" />
                <div className="w-12 h-2 bg-slate-700 absolute right-2/4" />
                <div className="w-12 h-2 bg-slate-700 absolute right-3/4" />
              </div>

              {/* Night vehicle headlights exiting Right -> Left */}
              <motion.div
                animate={opt.isPaused ? {} : { right: ['-30%', '135%'] }}
                transition={{ duration: 7, repeat: Infinity, ease: 'linear' }}
                className="absolute top-1/2 text-5xl flex items-center flex-row-reverse gap-2"
              >
                <div className="relative border-2 border-slate-400 p-2 rounded shadow-[0_0_30px_rgba(255,255,255,0.2)]">
                  {/* Glowing headlight beams effect */}
                  <div className="absolute top-3 -left-16 w-16 h-8 bg-gradient-to-r from-transparent to-white/30 rounded-l-full blur-sm pointer-events-none" />
                  <span className="absolute -top-6 right-0 text-[9px] bg-slate-700 text-white font-bold px-1 rounded uppercase tracking-wider font-mono">
                    EXIT_BOUND // PLZ-OUT
                  </span>
                  <div>🚗</div>
                </div>
                <div className="bg-slate-950/90 border border-slate-700 p-2 rounded font-mono text-[9px] text-slate-300">
                  <p className="font-bold text-white">PLATE: KA-51-MM-8812</p>
                  <p>SPEED: 65 KM/H</p>
                  <p>SETTLED: PASS_AUTOPAY</p>
                </div>
              </motion.div>
            </div>
          );

        case 'vip': // CAM-05 -> VIP Lane
          return (
            <div className="absolute inset-0 bg-slate-950 overflow-hidden border border-yellow-500/20" style={feedStyle}>
              {/* VIP Gold theme accents and grid */}
              <div className="absolute inset-0 opacity-15"
                style={{ backgroundImage: 'linear-gradient(rgba(234, 179, 8, 0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(234, 179, 8, 0.1) 1px, transparent 1px)', backgroundSize: '50px 50px' }}
              />
              <div className="absolute bottom-0 left-0 right-0 h-1/4 bg-slate-950/90 border-t border-yellow-500/10" />

              {/* VIP checkpoint scan lines */}
              <motion.div 
                animate={{ scale: [1, 1.05, 1] }}
                transition={{ duration: 3, repeat: Infinity }}
                className="absolute inset-0 neon-glow-gold pointer-events-none z-10 border border-yellow-500/10"
              />

              <div className="absolute inset-x-0 bottom-4 top-1/2 bg-slate-900 border-y border-yellow-500/10 flex items-center pr-32">
                <div className="w-12 h-3 bg-yellow-500/10 absolute left-1/3" />
                <div className="w-12 h-3 bg-yellow-500/10 absolute left-2/3" />
              </div>

              {/* Premium Luxury Speeder */}
              <motion.div
                animate={opt.isPaused ? {} : { left: ['-25%', '130%'] }}
                transition={{ duration: 6.5, repeat: Infinity, ease: 'linear' }}
                className="absolute top-1/2 text-6xl flex items-center gap-2"
              >
                <div className="relative border-2 border-yellow-500 p-2 rounded bg-yellow-950/20 shadow-[0_0_20px_rgba(234,179,8,0.2)]">
                  <span className="absolute -top-6 left-0 text-[9px] bg-yellow-500 text-slate-950 font-black px-1.5 rounded uppercase tracking-wider font-mono">
                    👑 VIP_ESCORT // LEVEL_5
                  </span>
                  <div style={{ transform: 'scaleX(-1)' }}>🏎️</div>
                </div>
                <div className="bg-slate-950/95 border border-yellow-500/50 p-2 rounded font-mono text-[9px] text-yellow-400">
                  <p className="font-bold text-white uppercase">USER: EXECUTIVE_PASS</p>
                  <p>SPEED: 84 KM/H</p>
                  <p className="text-yellow-500 font-bold">STATUS: FREE_PASSAGE</p>
                </div>
              </motion.div>
            </div>
          );

        case 'emergency': // CAM-06 -> Emergency Lane
          return (
            <div className="absolute inset-0 bg-slate-950 overflow-hidden" style={feedStyle}>
              {/* Emergency red/blue warning scan lines */}
              <div className="absolute inset-0 opacity-15"
                style={{ backgroundImage: 'linear-gradient(rgba(239, 68, 68, 0.08) 1px, transparent 1px), linear-gradient(90deg, rgba(59, 130, 246, 0.08) 1px, transparent 1px)', backgroundSize: '40px 40px' }}
              />
              <div className="absolute bottom-0 left-0 right-0 h-1/4 bg-slate-950/90 border-t border-red-500/20" />

              {/* Flashing strobe warning borders */}
              <div className="absolute inset-0 emergency-flasher pointer-events-none z-10 border border-red-500/10 opacity-70" />

              <div className="absolute inset-x-0 bottom-4 top-1/2 bg-slate-900 border-y border-red-500/20 flex items-center">
                <div className="w-12 h-3 bg-red-500/5 absolute left-1/3" />
                <div className="w-12 h-3 bg-blue-500/5 absolute left-2/3" />
              </div>

              {/* Emergency gate auto-opening arm */}
              <motion.div 
                initial={{ rotate: -75 }}
                animate={{ rotate: opt.isPaused ? -75 : [-75, -75, -75, -75] }}
                className="w-3 h-32 bg-blue-600 origin-bottom rounded-t border-2 border-white absolute right-32 bottom-4 z-10"
                style={{ transformOrigin: 'bottom center' }}
              />

              {/* Ambulance with bounding tracker and red/blue flashers */}
              <motion.div
                animate={opt.isPaused ? {} : { left: ['-30%', '135%'] }}
                transition={{ duration: 5, repeat: Infinity, ease: 'easeOut' }}
                className="absolute top-1/2 text-6xl flex items-center gap-2"
              >
                <div className="relative border-2 border-red-500 p-2.5 rounded bg-red-950/20 animate-pulse shadow-2xl">
                  {/* Strobe beacons */}
                  <span className="absolute -top-6 left-0 text-[9px] bg-red-500 text-white font-black px-1.5 py-0.5 rounded uppercase tracking-wider font-mono animate-pulse">
                    🚨 EMERGENCY_PRIORITY 🚨
                  </span>
                  <div style={{ transform: 'scaleX(-1)' }}>🚑</div>
                </div>
                <div className="bg-slate-950/95 border border-red-500/40 p-2.5 rounded font-mono text-[9px] text-red-400">
                  <p className="font-bold text-white">ID: EMG-RESP-04</p>
                  <p>SPEED: 110 KM/H</p>
                  <p className="text-blue-400 font-bold">STATUS: CLEAR_PASSAGE</p>
                </div>
              </motion.div>
            </div>
          );

        case 'entry': // CAM-01 -> North Entry
        default:
          return (
            <div className="absolute inset-0 bg-slate-900 overflow-hidden" style={feedStyle}>
              {/* Day approach grid */}
              <div className="absolute inset-0 opacity-20"
                style={{ backgroundImage: 'radial-gradient(circle, #3b82f6 1px, transparent 1px)', backgroundSize: '30px 30px' }}
              />
              <div className="absolute bottom-0 left-0 right-0 h-1/3 bg-slate-950/90" />

              {/* Scanline sweep */}
              <motion.div
                animate={{ left: ['0%', '100%', '0%'] }}
                transition={{ duration: 5, repeat: Infinity, ease: 'linear' }}
                className="absolute top-0 bottom-0 w-[2px] bg-blue-500/30 shadow-[0_0_10px_#3b82f6] z-10"
              />

              <div className="absolute inset-x-0 bottom-4 top-1/2 bg-slate-800 border-y border-white/5 flex items-center pr-32">
                <div className="w-12 h-2 bg-slate-700/60 absolute left-1/3" />
                <div className="w-12 h-2 bg-slate-700/60 absolute left-2/3" />
              </div>

              {/* Moderate Traffic Car 1 */}
              <motion.div
                animate={opt.isPaused ? {} : { left: ['-20%', '120%'] }}
                transition={{ duration: 7.5, repeat: Infinity, ease: 'linear' }}
                className="absolute top-1/2 text-6xl flex items-center gap-2"
              >
                <div className="relative border-2 border-blue-500 p-2 rounded">
                  <span className="absolute -top-6 left-0 text-[9px] bg-blue-500 text-slate-950 font-bold px-1 rounded uppercase tracking-wider font-mono">
                    CLASS_1 // DETECTED
                  </span>
                  <div style={{ transform: 'scaleX(-1)' }}>🚗</div>
                </div>
                <div className="bg-slate-950/90 border border-blue-500/30 p-1.5 rounded font-mono text-[9px] text-blue-400 leading-tight">
                  <p className="font-bold text-white">PLATE: KA-01-AB-1234</p>
                  <p>SPEED: 58 KM/H</p>
                  <p>TYPE: SEDAN</p>
                </div>
              </motion.div>

              {/* Moderate Traffic Car 2 */}
              <motion.div
                animate={opt.isPaused ? {} : { left: ['-25%', '130%'] }}
                transition={{ duration: 9.5, repeat: Infinity, ease: 'linear', delay: 3 }}
                className="absolute top-[52%] text-6xl flex items-center gap-2"
              >
                <div className="relative border-2 border-purple-500 p-2 rounded">
                  <span className="absolute -top-6 left-0 text-[9px] bg-purple-500 text-slate-950 font-bold px-1 rounded uppercase tracking-wider font-mono">
                    CLASS_2 // DETECTED
                  </span>
                  <div style={{ transform: 'scaleX(-1)' }}>🚙</div>
                </div>
                <div className="bg-slate-950/90 border border-purple-500/30 p-1.5 rounded font-mono text-[9px] text-purple-400 leading-tight">
                  <p className="font-bold text-white">PLATE: KA-02-CD-5678</p>
                  <p>SPEED: 48 KM/H</p>
                  <p>TYPE: SUV</p>
                </div>
              </motion.div>
            </div>
          );
      }
    };

    return (
      <div className={`absolute inset-0 bg-slate-950 ${getGlitchClass()}`}>
        {renderCamView()}
        {renderWeatherEffects()}
        
        {/* VHS Scanline Overlay */}
        <div className="absolute inset-0 bg-[linear-gradient(rgba(18,16,16,0)_50%,_rgba(0,0,0,0.25)_50%)] bg-[size:100%_4px] pointer-events-none opacity-40 z-20" />
      </div>
    );
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="p-8 responsive-padding"
    >
      {/* Survellance Center Header */}
      <div className="flex justify-between items-center mb-8 flex-wrap gap-4 border-b border-white/5 pb-6">
        <div>
          <h1 className="text-4xl font-black gradient-text uppercase tracking-tighter">SURVEILLANCE COMMAND CENTER</h1>
          <div className="flex items-center gap-3 mt-1 font-mono text-xs">
            <span className="flex items-center gap-1.5 text-red-500">
              <span className="w-2.5 h-2.5 bg-red-500 rounded-full animate-ping" />
              ● DIRECT LIVE FEED
            </span>
            <span className="text-slate-500">|</span>
            <span className="text-slate-400">TOTAL DETECTIONS: {totalDetections}</span>
            <span className="text-slate-500">|</span>
            <span className="text-slate-400 uppercase">SYS STATUS: RUNNING</span>
          </div>
        </div>

        {/* Global stream metrics */}
        <div className="flex gap-4">
          <div className="glass px-4 py-2 border border-white/5 rounded-xl font-mono text-[10px] uppercase text-slate-400 text-center leading-tight">
            <p className="text-slate-500 font-bold">SYS FPS</p>
            <p className="text-sm font-black text-blue-400 mt-0.5">{globalFps} FPS</p>
          </div>
          <div className="glass px-4 py-2 border border-white/5 rounded-xl font-mono text-[10px] uppercase text-slate-400 text-center leading-tight">
            <p className="text-slate-500 font-bold">BANDWIDTH</p>
            <p className="text-sm font-black text-purple-400 mt-0.5">{(globalBitrate / 1000).toFixed(2)} MBPS</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Column: Main Active Live Monitor Feed */}
        <div className="lg:col-span-2">
          {selectedCam && (
            <motion.div
              layoutId={`cam-card-${selectedCam.camera_id}`}
              className={`glass-premium rounded-3xl overflow-hidden relative border ${
                selectedCam.camera_type === 'vip' 
                  ? 'border-yellow-500/30 shadow-[0_0_30px_rgba(234,179,8,0.05)]' 
                  : selectedCam.camera_type === 'emergency'
                    ? 'border-red-500/30 shadow-[0_0_30px_rgba(239,68,68,0.05)]'
                    : 'border-white/5'
              }`}
            >
              {/* Dynamic simulated live feed overlay viewport */}
              <div className="relative bg-slate-950 aspect-video flex items-center justify-center overflow-hidden">
                {renderSimulatedFeed(selectedCam)}

                {/* Surveillance Target Scope Target */}
                <div className="absolute inset-0 border border-white/5 pointer-events-none pointer z-20 flex items-center justify-center">
                  <div className="w-10 h-10 border border-white/10 rounded-full flex items-center justify-center">
                    <div className="w-1.5 h-1.5 bg-white/20 rounded-full" />
                  </div>
                </div>

                {/* Dynamic Camera Overlays info */}
                <div className="absolute top-4 left-4 z-20 glass px-3 py-1.5 rounded-xl border border-white/5 font-mono text-[10px] leading-tight flex items-center gap-2">
                  <span className="font-black text-white">{selectedCam.camera_id}</span>
                  <span className="text-slate-500">/</span>
                  <span className="text-slate-400 uppercase">{selectedCam.camera_type || 'ANPR'}</span>
                </div>

                <div className="absolute top-4 right-4 z-20 glass px-3 py-1.5 rounded-xl border border-white/5 font-mono text-[10px] leading-tight flex items-center gap-2">
                  <span className={`w-2 h-2 rounded-full ${selectedCam.status === 'active' ? 'bg-green-500 animate-ping' : 'bg-red-500'}`} />
                  <span className={`font-bold ${selectedCam.status === 'active' ? 'text-green-400' : 'text-red-400'} uppercase`}>
                    {selectedCam.status}
                  </span>
                </div>

                <div className="absolute bottom-4 left-4 z-20 glass px-3 py-1.5 rounded-xl border border-white/5 font-mono text-[10px] text-slate-300">
                  {selectedCam.location.toUpperCase()}
                </div>

                <div className="absolute bottom-4 right-4 z-20 glass px-3 py-1.5 rounded-xl border border-white/5 font-mono text-[10px] text-slate-300 flex items-center gap-2">
                  <span>📶 98%</span>
                  <span>|</span>
                  <span>{new Date().toLocaleTimeString()}</span>
                </div>
              </div>

              {/* Feed Control Tools Action Bar */}
              <div className="p-6 bg-slate-900/60 border-t border-white/5">
                <div className="flex justify-between items-center flex-wrap gap-4">
                  {/* Action buttons */}
                  <div className="flex gap-2">
                    <button
                      onClick={() => toggleCamera(selectedCam)}
                      className={`px-4 py-2.5 rounded-xl font-mono text-xs uppercase tracking-wider font-bold transition-all ${
                        selectedCam.status === 'active'
                          ? 'bg-red-500/10 text-red-400 border border-red-500/20 hover:bg-red-500/25'
                          : 'bg-green-500/10 text-green-400 border border-green-500/20 hover:bg-green-500/25'
                      }`}
                    >
                      {selectedCam.status === 'active' ? 'Deactivate Feed' : 'Activate Feed'}
                    </button>
                    
                    <button
                      onClick={() => captureSnapshot(selectedCam.camera_id)}
                      disabled={selectedCam.status !== 'active'}
                      className="px-4 py-2.5 rounded-xl glass border border-white/5 hover:bg-white/5 font-mono text-xs uppercase tracking-wider disabled:opacity-50"
                    >
                      📸 Capture Snapshot
                    </button>

                    <button
                      onClick={() => setFullscreenCam(selectedCam)}
                      disabled={selectedCam.status !== 'active'}
                      className="px-4 py-2.5 rounded-xl glass border border-white/5 hover:bg-white/5 font-mono text-xs uppercase tracking-wider disabled:opacity-50"
                    >
                      🔍 Maximize Live View
                    </button>
                  </div>

                  {/* Playhead Timeline slider simulation */}
                  <div className="flex items-center gap-3 font-mono text-xs">
                    <span className="text-slate-500">TIMESHIFT</span>
                    <input 
                      type="range" 
                      min="0" 
                      max="100" 
                      value={timelineVal} 
                      onChange={e => setTimelineVal(parseInt(e.target.value))}
                      className="w-32 accent-blue-500" 
                    />
                    <span className="text-blue-400 font-bold">LIVE</span>
                  </div>
                </div>

                {/* Subtitle presets and customization panel */}
                {selectedCam.status === 'active' && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6 pt-6 border-t border-white/5">
                    {/* Environmental variations selections */}
                    <div className="space-y-3">
                      <h4 className="font-mono text-xs text-slate-500 font-bold uppercase tracking-wider">ENVIRONMENT ADJUSTMENT</h4>
                      <div className="flex gap-4">
                        <div>
                          <p className="text-[10px] text-slate-600 font-mono font-bold mb-1 uppercase">WEATHER CONDITION</p>
                          <div className="flex gap-1.5">
                            {['sunny', 'rain', 'fog'].map(w => (
                              <button
                                key={w}
                                onClick={() => updateCamOpt(selectedCam.camera_id, 'weather', w)}
                                className={`px-2.5 py-1 text-[10px] rounded uppercase font-mono tracking-tighter ${
                                  getCamOpt(selectedCam.camera_id).weather === w 
                                    ? 'bg-blue-600 text-white font-black' 
                                    : 'bg-white/5 text-slate-400 hover:bg-white/10'
                                }`}
                              >
                                {w}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div>
                          <p className="text-[10px] text-slate-600 font-mono font-bold mb-1 uppercase">LIGHTING EFFECT</p>
                          <div className="flex gap-1.5">
                            {['day', 'sunset', 'night'].map(l => (
                              <button
                                key={l}
                                onClick={() => updateCamOpt(selectedCam.camera_id, 'lighting', l)}
                                className={`px-2.5 py-1 text-[10px] rounded uppercase font-mono tracking-tighter ${
                                  getCamOpt(selectedCam.camera_id).lighting === l 
                                    ? 'bg-purple-600 text-white font-black' 
                                    : 'bg-white/5 text-slate-400 hover:bg-white/10'
                                }`}
                              >
                                {l}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Quick zoom controls */}
                    <div className="space-y-3">
                      <h4 className="font-mono text-xs text-slate-500 font-bold uppercase tracking-wider">LENS ZOOM AMPLIFICATION</h4>
                      <div>
                        <p className="text-[10px] text-slate-600 font-mono font-bold mb-1 uppercase">ZOOM LEVEL</p>
                        <div className="flex gap-2">
                          {[1, 2, 4].map(z => (
                            <button
                              key={z}
                              onClick={() => updateCamOpt(selectedCam.camera_id, 'zoom', z)}
                              className={`w-10 py-1 text-xs rounded font-mono font-bold ${
                                getCamOpt(selectedCam.camera_id).zoom === z 
                                  ? 'bg-teal-500 text-slate-950 font-black' 
                                  : 'bg-white/5 text-slate-400 hover:bg-white/10'
                              }`}
                            >
                              {z}X
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {/* AI Analytics Panel for selected camera */}
          {selectedCam && selectedCam.status === 'active' && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-6 glass p-6 border border-white/5"
            >
              <h3 className="text-lg font-black font-mono tracking-tighter uppercase mb-4 text-white">🤖 Real-Time AI Diagnostics</h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="bg-black/40 p-4 border border-white/5 rounded-2xl">
                  <p className="text-[9px] text-slate-500 font-bold uppercase font-mono">Lane Congestion</p>
                  <p className={`text-xl font-black tracking-tight ${
                    getCamOpt(selectedCam.camera_id).congestion === 'High' ? 'text-red-400' : 'text-green-400'
                  }`}>
                    {getCamOpt(selectedCam.camera_id).congestion}
                  </p>
                </div>

                <div className="bg-black/40 p-4 border border-white/5 rounded-2xl">
                  <p className="text-[9px] text-slate-500 font-bold uppercase font-mono">Traffic Flow density</p>
                  <p className="text-xl font-black text-white font-mono">{getCamOpt(selectedCam.camera_id).density}%</p>
                </div>

                <div className="bg-black/40 p-4 border border-white/5 rounded-2xl">
                  <p className="text-[9px] text-slate-500 font-bold uppercase font-mono">Active Target count</p>
                  <p className="text-xl font-black text-teal-400 font-mono">
                    {selectedCam.camera_type === 'heavy' ? '02' : selectedCam.camera_type === 'entry' ? '02' : '01'}
                  </p>
                </div>

                <div className="bg-black/40 p-4 border border-white/5 rounded-2xl">
                  <p className="text-[9px] text-slate-500 font-bold uppercase font-mono">Security Check status</p>
                  <span className={`px-2 py-0.5 rounded text-[10px] font-black uppercase inline-block mt-1 ${
                    selectedCam.camera_type === 'vip' 
                      ? 'bg-yellow-500/20 text-yellow-400 border border-yellow-500/30' 
                      : selectedCam.camera_type === 'emergency'
                        ? 'bg-blue-500/20 text-blue-400 border border-blue-500/30'
                        : 'bg-green-500/20 text-green-400 border border-green-500/30'
                  }`}>
                    {selectedCam.camera_type === 'vip' ? 'GOLD_LEVEL' : selectedCam.camera_type === 'emergency' ? 'EMG_OVERRIDE' : 'SCAN_ACTIVE'}
                  </span>
                </div>
              </div>
            </motion.div>
          )}
        </div>

        {/* Right Column: Multi-Camera Feed Selector Sidebar */}
        <div className="space-y-4">
          <h3 className="text-lg font-black font-mono tracking-tighter uppercase text-white mb-2">Camera Grid Selector</h3>
          
          <div className="space-y-4 max-h-[85vh] overflow-y-auto pr-2 custom-scrollbar">
            {cameras.map((cam, i) => {
              const camOpt = getCamOpt(cam.camera_id);
              const isSelected = selectedCam?.id === cam.id;
              
              return (
                <motion.div
                  key={cam.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.05 }}
                  onClick={() => setSelectedCam(cam)}
                  whileHover={{ scale: 1.02 }}
                  className={`p-4 rounded-3xl cursor-pointer transition-all border relative overflow-hidden ${
                    isSelected
                      ? cam.camera_type === 'vip'
                        ? 'bg-yellow-500/10 border-yellow-500/40 shadow-[0_0_20px_rgba(234,179,8,0.1)]'
                        : cam.camera_type === 'emergency'
                          ? 'bg-red-500/10 border-red-500/40 shadow-[0_0_20px_rgba(239,68,68,0.1)]'
                          : 'bg-blue-600/10 border-blue-500/40 shadow-[0_0_20px_rgba(59,130,246,0.15)]'
                      : 'glass hover:bg-slate-800/20'
                  }`}
                >
                  <div className="flex justify-between items-start mb-3">
                    <div>
                      <h4 className="font-black text-sm text-white font-mono flex items-center gap-1.5">
                        {cam.camera_id}
                        {isSelected && <span className="w-1.5 h-1.5 bg-blue-400 rounded-full animate-ping" />}
                      </h4>
                      <p className="text-[10px] text-slate-500 font-bold uppercase mt-0.5">{cam.location}</p>
                    </div>
                    <span className={`px-2.5 py-0.5 rounded text-[10px] font-black uppercase ${
                      cam.status === 'active' ? 'bg-green-500/10 text-green-400' : 'bg-red-500/10 text-red-400'
                    }`}>
                      {cam.status}
                    </span>
                  </div>

                  {/* Micro Camera Preview Thumbnail */}
                  <div className="h-20 bg-slate-950 rounded-xl overflow-hidden relative flex items-center justify-center border border-white/5 select-none mb-3">
                    {renderSimulatedFeed(cam)}
                    <div className="absolute inset-0 bg-black/10 pointer-events-none" />
                    <span className="absolute top-1 right-2 font-mono text-[8px] text-slate-500">📶 98%</span>
                    <span className="absolute bottom-1 left-2 font-mono text-[8px] text-slate-500 uppercase">{cam.camera_type || 'ANPR'}</span>
                  </div>

                  {/* Signal Strength & Metadata footer */}
                  <div className="flex justify-between items-center text-[9px] font-mono text-slate-500 border-t border-white/5 pt-2 flex-wrap">
                    <span>{camOpt.fps} FPS</span>
                    <span>|</span>
                    <span>{(globalBitrate / 1200).toFixed(0)} KBPS</span>
                    <span>|</span>
                    <span className="capitalize">{camOpt.weather} / {camOpt.lighting}</span>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>

      </div>

      {/* Futuristic Fullscreen Camera Viewer Modal */}
      <AnimatePresence>
        {fullscreenCam && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-slate-950/95 backdrop-blur-md z-[120] flex items-center justify-center p-6 overflow-y-auto"
          >
            <motion.div
              initial={{ scale: 0.9, y: 30 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 30 }}
              className="glass p-8 rounded-[40px] border border-white/10 w-full max-w-5xl shadow-2xl relative"
            >
              {/* Close Button */}
              <button 
                onClick={() => setFullscreenCam(null)} 
                className="absolute top-6 right-6 p-3 hover:bg-white/5 rounded-full text-slate-400 hover:text-white transition-all text-xl"
              >
                ✕
              </button>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Visual Viewport aspect ratio */}
                <div className="lg:col-span-2 space-y-4">
                  <div className="relative bg-slate-950 aspect-video rounded-3xl overflow-hidden border border-white/10 shadow-inner flex items-center justify-center">
                    {renderSimulatedFeed(fullscreenCam, true)}
                    
                    {/* Diagnostic overlays */}
                    <div className="absolute top-6 left-6 z-20 glass px-4 py-2 rounded-2xl border border-white/10 font-mono text-xs text-white">
                      {fullscreenCam.camera_id} // {fullscreenCam.location.toUpperCase()}
                    </div>
                    <div className="absolute bottom-6 right-6 z-20 glass px-4 py-2 rounded-2xl border border-white/10 font-mono text-xs text-slate-300">
                      LIVE // {new Date().toLocaleTimeString()}
                    </div>
                  </div>

                  <div className="flex gap-4">
                    <button
                      onClick={() => captureSnapshot(fullscreenCam.camera_id)}
                      className="px-6 py-3 rounded-2xl bg-blue-600 hover:bg-blue-500 text-white font-mono text-xs uppercase tracking-widest font-black"
                    >
                      📸 Snapshot
                    </button>
                    <button
                      onClick={() => toggleCamera(fullscreenCam)}
                      className={`px-6 py-3 rounded-2xl font-mono text-xs uppercase tracking-widest font-black ${
                        fullscreenCam.status === 'active' ? 'bg-red-500/20 text-red-400' : 'bg-green-500/20 text-green-400'
                      }`}
                    >
                      {fullscreenCam.status === 'active' ? 'Deactivate' : 'Activate'}
                    </button>
                  </div>
                </div>

                {/* Surveillance Analytics Sidebar */}
                <div className="space-y-6 flex flex-col justify-between">
                  <div>
                    <h2 className="text-2xl font-black font-mono tracking-tighter uppercase text-white mb-2">{fullscreenCam.camera_id} Analytics</h2>
                    <p className="text-xs text-slate-500 font-mono font-bold uppercase tracking-wider">{fullscreenCam.location}</p>
                    
                    <div className="space-y-4 mt-6">
                      <div className="bg-black/30 p-4 border border-white/5 rounded-2xl font-mono text-xs">
                        <p className="text-slate-500 font-bold uppercase">Target classification</p>
                        <p className="text-base font-black text-white mt-1 uppercase">
                          {fullscreenCam.camera_type === 'vip' ? 'GOLD VIP Luxury class' : fullscreenCam.camera_type === 'heavy' ? 'Heavy Transit/Carrier Class' : 'Class-1 Passenger Sedan'}
                        </p>
                      </div>

                      <div className="bg-black/30 p-4 border border-white/5 rounded-2xl font-mono text-xs">
                        <p className="text-slate-500 font-bold uppercase">Telemetry speed log</p>
                        <p className="text-base font-black text-teal-400 mt-1">
                          {fullscreenCam.camera_type === 'speed' ? '142 KM/H [VIOLATION]' : fullscreenCam.camera_type === 'vip' ? '84 KM/H [STEADY]' : '58 KM/H [STEADY]'}
                        </p>
                      </div>

                      <div className="bg-black/30 p-4 border border-white/5 rounded-2xl font-mono text-xs">
                        <p className="text-slate-500 font-bold uppercase">Weather / Lighting context</p>
                        <p className="text-base font-black text-purple-400 mt-1 uppercase">
                          {getCamOpt(fullscreenCam.camera_id).weather} / {getCamOpt(fullscreenCam.camera_id).lighting}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="border-t border-white/5 pt-6 font-mono text-[10px] text-slate-500 space-y-2">
                    <p>FEED HOST: localhost:5000</p>
                    <p>LINK QUALITY: EXCELLENT [📶 98%]</p>
                    <p>STREAM BITRATE: {globalBitrate} KBPS</p>
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}
