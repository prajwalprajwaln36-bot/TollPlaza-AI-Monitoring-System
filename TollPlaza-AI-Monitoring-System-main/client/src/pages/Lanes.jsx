import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import api from '../api/axios'
import { toast } from 'react-hot-toast'
import { useLiveSystem } from '../contexts/LiveSystemContext'
import LivePlazaSimulator from '../components/LivePlazaSimulator'

export default function Lanes() {
  const { lanes, refreshSystemData } = useLiveSystem()

  // Dynamic UI States
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [deploying, setDeploying] = useState(false)
  const [deployLaneNumber, setDeployLaneNumber] = useState('')
  const [showDeployDrawer, setShowDeployDrawer] = useState(false)
  const [deletingLane, setDeletingLane] = useState(null)
  const [toggleConfirmLane, setToggleConfirmLane] = useState(null)
  const [closingTransition, setClosingTransition] = useState({})
  const [isProcessingAction, setIsProcessingAction] = useState(false)

  // Listeners for ESC key modal closure support
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setDeletingLane(null);
        setToggleConfirmLane(null);
        setShowDeployDrawer(false);
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Flow details helper
  const getFlowColor = (flow) => {
    switch(flow) {
      case 'low': return { bar: 'bg-green-500', text: 'text-green-400', bg: 'bg-green-500/20', glow: 'shadow-[0_0_15px_rgba(34,197,94,0.25)]' }
      case 'medium': return { bar: 'bg-yellow-500', text: 'text-yellow-400', bg: 'bg-yellow-500/20', glow: 'shadow-[0_0_15px_rgba(234,179,8,0.25)]' }
      case 'high': return { bar: 'bg-orange-500', text: 'text-orange-400', bg: 'bg-orange-500/20', glow: 'shadow-[0_0_15px_rgba(249,115,22,0.25)]' }
      case 'jammed': return { bar: 'bg-red-500', text: 'text-red-400', bg: 'bg-red-500/20', glow: 'shadow-[0_0_15px_rgba(239,68,68,0.25)]' }
      default: return { bar: 'bg-slate-500', text: 'text-slate-400', bg: 'bg-slate-500/20', glow: '' }
    }
  }

  const getFlowWidth = (flow) => {
    switch(flow) {
      case 'low': return '25%'
      case 'medium': return '50%'
      case 'high': return '75%'
      case 'jammed': return '100%'
      default: return '0%'
    }
  }

  // AI Recommendation Engine Calculations
  const getAIRecommendation = () => {
    const closedLanes = lanes.filter(l => l.status === 'closed');
    const heavilyCongested = lanes.filter(l => (l.traffic_flow === 'high' || l.traffic_flow === 'jammed') && l.status === 'open');
    
    if (heavilyCongested.length > 0 && closedLanes.length > 0) {
      const suggestOpen = closedLanes[0];
      return {
        message: `AI recommendation: Traffic flow is critically heavy. Reopen Closed Lane Node ${suggestOpen.lane_number} to redistribute vehicle pressure.`,
        actionText: `Open Lane ${suggestOpen.lane_number}`,
        action: () => triggerToggleStatus(suggestOpen)
      };
    }

    if (heavilyCongested.length > 0) {
      // Suggest deploying a new node
      const nextLaneNum = Math.max(...lanes.map(l => l.lane_number), 0) + 1;
      return {
        message: `AI recommendation: High traffic density detected on all open routes. Deploy new Lane Node ${nextLaneNum} to establish extra throughput bandwidth.`,
        actionText: `Deploy Lane Node ${nextLaneNum}`,
        action: () => triggerDeployNode(nextLaneNum)
      };
    }

    if (lanes.length === 1) {
      return {
        message: `AI recommendation: Single lane bottleneck warning. Deploy a backup Lane Node to secure toll plaza redundancy.`,
        actionText: `Deploy Backup Lane`,
        action: () => {
          const nextLaneNum = Math.max(...lanes.map(l => l.lane_number), 0) + 1;
          triggerDeployNode(nextLaneNum);
        }
      };
    }

    return {
      message: `AI recommendation: Neural grid throughput is currently optimal. Traffic is balanced. All transceivers healthy.`,
      actionText: null,
      action: null
    };
  }

  const recommendation = getAIRecommendation();

  // 1. Toggle Open/Close Lane Controller
  const triggerToggleStatus = async (lane) => {
    setIsProcessingAction(true);
    setToggleConfirmLane(null);
    const isCurrentlyOpen = lane.status === 'open';
    const targetStatus = isCurrentlyOpen ? 'closed' : 'open';

    // Optimistic / Transitional UI Update
    if (isCurrentlyOpen) {
      setClosingTransition(prev => ({ ...prev, [lane.id]: 'CLOSING' }));
      toast.success(`⚠️ Initiating barrier close cycle on Lane ${lane.lane_number}...`);
      await new Promise(r => setTimeout(r, 1200)); // Barrier arm closing delay
    }

    try {
      await api.put(`/toll-lanes/${lane.id}/status`, { status: targetStatus });
      setClosingTransition(prev => ({ ...prev, [lane.id]: targetStatus.toUpperCase() }));
      toast.success(`Lane ${lane.lane_number} is now ${targetStatus.toUpperCase()}!`);
      refreshSystemData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error updating status');
      setClosingTransition(prev => ({ ...prev, [lane.id]: isCurrentlyOpen ? 'OPEN' : 'CLOSED' }));
    } finally {
      setIsProcessingAction(false);
    }
  }

  // 2. Deploy Lane Node Controller
  const triggerDeployNode = async (laneNumToDeploy) => {
    const targetNum = parseInt(laneNumToDeploy);
    if (!targetNum || targetNum <= 0) return toast.error('Enter a valid positive lane number');

    // Duplicate check
    const isDuplicate = lanes.some(l => l.lane_number === targetNum);
    if (isDuplicate) return toast.error(`Grid Collision: Lane Node ${targetNum} already registered!`);

    setDeploying(true);
    setShowDeployDrawer(false);

    try {
      // Simulate deployment sequence matrix overlay
      await new Promise(r => setTimeout(r, 2000));

      const randomFlows = ['low', 'medium'];
      const finalFlow = randomFlows[Math.floor(Math.random() * randomFlows.length)];

      const res = await api.post('/toll-lanes', {
        lane_number: targetNum,
        status: 'open',
        traffic_flow: finalFlow,
        prediction_score: parseFloat((Math.random() * 30 + 40).toFixed(2))
      });

      toast.success(`🚀 Lane Node ${targetNum} deployed successfully on the active grid!`);
      setDeployLaneNumber('');
      refreshSystemData();

      // Auto scroll to bottom where new lane is created
      setTimeout(() => {
        window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
      }, 500);

    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to deploy lane node');
    } finally {
      setDeploying(false);
    }
  }

  // 3. Delete Lane Node Controller
  const triggerDeleteLane = async () => {
    if (!deletingLane) return;
    setIsProcessingAction(true);

    try {
      const res = await api.delete(`/toll-lanes/${deletingLane.id}`);
      toast.success(res.data.message || `Lane Node ${deletingLane.lane_number} successfully deleted.`);
      setDeletingLane(null);
      refreshSystemData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'System error decommissioning lane node.');
    } finally {
      setIsProcessingAction(false);
    }
  }

  // Real-time Search & Status Filtering
  const filteredLanes = lanes.filter(lane => {
    const matchesSearch = String(lane.lane_number).includes(searchQuery);
    const matchesStatus = 
      statusFilter === 'all' 
      ? true 
      : statusFilter === 'open' 
        ? lane.status === 'open' 
        : lane.status === 'closed';
    return matchesSearch && matchesStatus;
  });

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="p-8 responsive-padding min-h-screen relative"
    >
      {/* Master Holographic Loading Layer */}
      {deploying && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="fixed inset-0 bg-black/90 backdrop-blur-md z-[200] flex flex-col items-center justify-center text-center p-6"
        >
          <div className="relative w-28 h-28 flex items-center justify-center mb-6">
            <div className="absolute inset-0 border-[3px] border-blue-500/10 rounded-full" />
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 1.5, repeat: Infinity, ease: 'linear' }}
              className="absolute inset-0 border-[3px] border-blue-500 border-t-transparent rounded-full shadow-[0_0_30px_rgba(59,130,246,0.3)]"
            />
            <span className="text-3xl animate-bounce">🤖</span>
          </div>
          <h2 className="text-xl md:text-2xl font-black text-blue-400 uppercase tracking-widest animate-pulse">
            Deploying Lane Node...
          </h2>
          <p className="text-xs text-slate-500 font-mono max-w-sm mt-2 leading-relaxed">
            Synchronizing telemetry transceivers. Injecting database records. Establishing active RFID signal links.
          </p>
        </motion.div>
      )}

      {/* Header */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6 mb-12">
        <div>
          <motion.h1
            className="text-4xl font-black gradient-text uppercase tracking-tighter"
            animate={{ backgroundPosition: ['0%', '100%'] }}
            transition={{ duration: 3, repeat: Infinity, repeatType: 'reverse' }}
            style={{ backgroundSize: '200% 200%' }}
          >
            🛣️ Toll Lane Management
          </motion.h1>
          <p className="text-slate-500 text-sm font-bold tracking-widest mt-1 uppercase">
            Active Plaza Lane Configurations
          </p>
        </div>

        <div className="flex items-center gap-3 w-full lg:w-auto">
          {/* Search */}
          <div className="relative flex-1 lg:flex-none">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500">🔍</span>
            <input
              type="number"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search lane number"
              className="w-full lg:w-48 bg-black/40 border border-white/5 pl-8 pr-3 py-2 rounded-xl text-xs text-white focus:border-blue-500 transition-all font-mono"
            />
          </div>

          {/* Status Filters */}
          <div className="flex bg-black/40 border border-white/5 p-1 rounded-xl">
            {['all', 'open', 'closed'].map(f => (
              <button
                key={f}
                onClick={() => setStatusFilter(f)}
                className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all ${
                  statusFilter === f
                    ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20'
                    : 'text-slate-500 hover:text-slate-300'
                }`}
              >
                {f}
              </button>
            ))}
          </div>

          {/* Deploy Node Trigger */}
          <button
            onClick={() => setShowDeployDrawer(true)}
            className="px-5 py-3 bg-gradient-to-r from-blue-600 to-indigo-500 text-white font-black text-xs uppercase tracking-widest rounded-xl hover:from-blue-500 hover:to-indigo-400 transition-all shadow-lg shadow-blue-500/20 active:scale-95 flex items-center gap-2"
          >
            ➕ Deploy Node
          </button>
        </div>
      </div>

      {/* AI Recommendation Banner */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-8 p-5 bg-gradient-to-r from-purple-500/5 to-pink-500/5 border border-purple-500/10 rounded-2xl flex flex-col md:flex-row justify-between items-start md:items-center gap-4 relative overflow-hidden shadow-[0_0_30px_rgba(139,92,246,0.02)]"
      >
        <div className="absolute top-0 left-0 w-1.5 h-full bg-gradient-to-b from-purple-500 to-pink-500 animate-pulse" />
        <div className="flex items-center gap-3">
          <span className="text-xl animate-pulse">🧠</span>
          <div>
            <h4 className="text-[10px] font-black text-purple-400 uppercase tracking-widest">Plaza Autopilot Core</h4>
            <p className="text-xs text-slate-300 font-bold mt-0.5 leading-relaxed">{recommendation.message}</p>
          </div>
        </div>
        {recommendation.actionText && (
          <button
            onClick={recommendation.action}
            className="px-4 py-2 text-[10px] font-black uppercase tracking-widest bg-purple-500/15 border border-purple-500/30 hover:bg-purple-500 text-purple-200 hover:text-white rounded-xl transition-all"
          >
            {recommendation.actionText}
          </button>
        )}
      </motion.div>

      {/* Dynamic Grid Layout */}
      {filteredLanes.length === 0 ? (
        <div className="text-center py-24 bg-black/20 rounded-3xl border border-white/5">
          <span className="text-4xl block mb-4">🛣️</span>
          <p className="text-slate-400 font-black uppercase text-sm tracking-widest">No matching active lanes found</p>
          <p className="text-[10px] text-slate-600 font-bold uppercase mt-1">Try expanding the search parameters</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-12">
          <AnimatePresence mode="popLayout">
            {filteredLanes.map((lane, i) => {
              const colors = getFlowColor(lane.traffic_flow);
              
              // Determine transition override status
              const currentTransition = closingTransition[lane.id] || lane.status.toUpperCase();
              
              // Closed style variables
              const isClosed = currentTransition === 'CLOSED';
              const isClosing = currentTransition === 'CLOSING';

              return (
                <motion.div
                  key={lane.id}
                  layout
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  transition={{ type: 'spring', damping: 22, stiffness: 180 }}
                  className={`glass-premium p-6 rounded-3xl border-l-4 transition-all duration-500 relative overflow-hidden group ${
                    isClosed
                      ? 'border-red-500 shadow-[0_0_25px_rgba(239,68,68,0.08)] bg-red-950/5'
                      : isClosing
                        ? 'border-orange-500 bg-orange-950/5 animate-pulse'
                        : 'border-green-500 hover:border-blue-500/50'
                  }`}
                >
                  {/* Closed warning scanline overlays */}
                  {isClosed && (
                    <div className="absolute inset-0 pointer-events-none bg-red-500/5 z-0 animate-pulse" />
                  )}

                  <div className="relative z-10 flex flex-col justify-between h-full">
                    {/* Header */}
                    <div className="flex justify-between items-start mb-6">
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="text-2xl font-black text-white uppercase tracking-tighter">Lane {lane.lane_number}</h3>
                          {lane.lane_number === 1 && (
                            <span className="px-2 py-0.5 rounded bg-purple-500/10 text-purple-400 border border-purple-500/20 text-[8px] font-black uppercase tracking-wider">
                              EMERGENCY
                            </span>
                          )}
                          {lane.lane_number === 4 && (
                            <span className="px-2 py-0.5 rounded bg-blue-500/10 text-blue-400 border border-blue-500/20 text-[8px] font-black uppercase tracking-wider">
                              VIP
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-400 font-bold uppercase mt-1">
                          {isClosed ? '🔴 Closed' : isClosing ? '⚡ Closing Barrier' : '🟢 Active'}
                        </p>
                      </div>

                      <div className="flex gap-2">
                        {/* Traffic Flow Badge */}
                        <span className={`px-2.5 py-1 rounded-lg text-[9px] font-black uppercase tracking-wider border ${colors.bg} ${colors.text} border-white/5`}>
                          Flow: {lane.traffic_flow?.toUpperCase() || 'LOW'}
                        </span>
                        
                        {/* Delete Node (Hide if protected lane 1 or 4) */}
                        {lane.lane_number !== 1 && lane.lane_number !== 4 && (
                          <button
                            onClick={() => setDeletingLane(lane)}
                            className="p-2 bg-red-500/5 border border-red-500/10 hover:bg-red-500 hover:border-red-400 text-red-400 hover:text-white rounded-lg transition-all"
                            title="Delete Node"
                          >
                            🗑️
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Simulation / Visuals Gate */}
                    <div className="relative h-24 bg-black/60 rounded-2xl border border-white/5 mb-6 overflow-hidden flex items-center justify-center p-3">
                       <div className="absolute inset-0 cyber-grid opacity-10" />
                       
                       {/* Moving road lines */}
                       {!isClosed && !isClosing && (
                         <div className="absolute inset-x-0 inset-y-6 bg-slate-900 border-y border-white/5">
                            <div className="absolute inset-0 road-animate opacity-10" />
                         </div>
                       )}

                       {/* Gate barrier visual indicator */}
                       <div className="absolute right-4 top-1/2 -translate-y-1/2 flex items-center gap-3 z-20 bg-slate-950/80 px-4 py-2 border border-white/5 rounded-xl">
                         <div className="flex flex-col items-center justify-center">
                            <div className="w-1.5 h-1.5 rounded-full mb-1 animate-ping bg-blue-500" />
                            <span className="text-[6px] text-slate-500 font-bold uppercase">Gate</span>
                         </div>
                         <motion.div 
                           animate={{ rotate: (isClosed || isClosing) ? 0 : -90 }}
                           transition={{ duration: 0.8 }}
                           className="w-1.5 h-10 bg-gradient-to-b from-red-500 via-white to-red-500 rounded shadow-md origin-bottom border border-white/10"
                         />
                       </div>

                       {/* Holographic closing scan overlay */}
                       {(isClosed || isClosing) && (
                         <motion.div 
                           initial={{ opacity: 0 }}
                           animate={{ opacity: 1 }}
                           className="absolute inset-0 bg-red-950/20 backdrop-blur-[1px] flex flex-col items-center justify-center z-10"
                         >
                            <span className="text-[9px] font-black text-red-400 uppercase tracking-[0.2em] animate-pulse">
                              LANE SECURED - CLOSED
                            </span>
                         </motion.div>
                       )}

                       {/* Standard status metrics */}
                       {!isClosed && !isClosing && (
                         <div className="absolute left-6 top-1/2 -translate-y-1/2 text-left z-10">
                           <p className="text-[8px] text-slate-500 font-bold uppercase">Throughput Flow</p>
                           <p className="text-lg font-black text-blue-400 animate-pulse italic">PASSING LIVE</p>
                         </div>
                       )}
                    </div>

                    {/* Stats Telemetry */}
                    <div className="space-y-4 mb-6">
                      {/* Vehicles count */}
                      <div>
                        <div className="flex justify-between text-[10px] font-bold text-slate-400 mb-1.5 uppercase">
                          <span>Vehicles Processed</span>
                          <span className="text-blue-400 font-mono text-xs">{isClosed ? 0 : lane.vehicle_count}</span>
                        </div>
                        <div className="h-1.5 bg-slate-800/40 rounded-full overflow-hidden border border-white/5">
                          <motion.div
                            className="h-full bg-gradient-to-r from-blue-500 to-indigo-500 shadow-[0_0_10px_rgba(59,130,246,0.3)]"
                            initial={{ width: 0 }}
                            animate={{ width: isClosed ? '0%' : `${Math.min(lane.vehicle_count * 2, 100)}%` }}
                            transition={{ duration: 1 }}
                          />
                        </div>
                      </div>

                      {/* Traffic Congestion flow */}
                      <div>
                        <div className="flex justify-between text-[10px] font-bold text-slate-400 mb-1.5 uppercase">
                          <span>Congestion Rate</span>
                          <span className={`font-mono text-xs ${isClosed ? 'text-red-400' : colors.text}`}>
                            {isClosed ? '0%' : getFlowWidth(lane.traffic_flow)}
                          </span>
                        </div>
                        <div className="h-1.5 bg-slate-800/40 rounded-full overflow-hidden border border-white/5">
                          <motion.div
                            className={`h-full rounded-full ${isClosed ? 'bg-red-500' : colors.bar} ${isClosed ? '' : colors.glow}`}
                            initial={{ width: 0 }}
                            animate={{ width: isClosed ? '0%' : getFlowWidth(lane.traffic_flow) }}
                            transition={{ duration: 1.5 }}
                          />
                        </div>
                      </div>

                      {/* AI Prediction flow */}
                      <div>
                        <div className="flex justify-between text-[10px] font-bold text-slate-400 mb-1.5 uppercase">
                          <span>AI Congestion Level</span>
                          <span className="text-purple-400 font-mono text-xs">{isClosed ? '0%' : `${lane.prediction_score || 0}%`}</span>
                        </div>
                        <div className="h-1.5 bg-slate-800/40 rounded-full overflow-hidden border border-white/5">
                          <motion.div
                            className="h-full bg-gradient-to-r from-purple-500 to-pink-500"
                            initial={{ width: 0 }}
                            animate={{ width: isClosed ? '0%' : `${lane.prediction_score || 0}%` }}
                            transition={{ duration: 1.5 }}
                          />
                        </div>
                      </div>
                    </div>

                    {/* Master Action Toggle */}
                    <button
                      onClick={() => setToggleConfirmLane(lane)}
                      disabled={isProcessingAction}
                      className={`w-full py-4 rounded-2xl font-black text-xs uppercase tracking-widest transition-all duration-300 ${
                        isClosed
                          ? 'bg-gradient-to-r from-green-600 to-emerald-500 hover:from-green-500 hover:to-emerald-400 text-white shadow-lg shadow-green-500/20'
                          : 'bg-gradient-to-r from-red-600/10 to-red-500/15 text-red-400 border border-red-500/25 hover:bg-red-600 hover:text-white shadow-lg'
                      }`}
                    >
                      {isClosed ? '🟢 Activate Lane' : '🔴 Decommission Lane'}
                    </button>
                  </div>
                </motion.div>
              )
            })}
          </AnimatePresence>
        </div>
      )}

      {/* Autonomous live visualizer simulator section */}
      <LivePlazaSimulator lanes={lanes} />

      {/* Summary Footer Statistics Panel */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="glass p-6 rounded-3xl mt-12 relative overflow-hidden border border-white/5"
      >
        <h3 className="text-lg font-black uppercase italic tracking-tighter mb-6 text-white">📊 Central Metrics Overview</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: 'Active Open Lanes', value: lanes.filter(l => l.status === 'open').length, color: 'text-green-400' },
            { label: 'Decommissioned Lanes', value: lanes.filter(l => l.status === 'closed').length, color: 'text-red-400' },
            { label: 'Vehicles Tracked', value: lanes.reduce((sum, l) => sum + l.vehicle_count, 0), color: 'text-blue-400 font-mono' },
            { label: 'Autopilot Avg Efficiency', value: lanes.length > 0 ? (lanes.reduce((sum, l) => sum + l.prediction_score, 0) / lanes.length).toFixed(1) + '%' : '0%', color: 'text-purple-400 font-mono' }
          ].map((stat, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: i * 0.1 }}
              className="bg-black/30 p-4 rounded-2xl border border-white/5 text-center"
            >
              <div className={`text-2xl font-black italic ${stat.color}`}>{stat.value}</div>
              <div className="text-[10px] text-slate-500 font-bold uppercase mt-1 tracking-wider">{stat.label}</div>
            </motion.div>
          ))}
        </div>
      </motion.div>

      {/* ========================================================================= */}
      {/* 🚀 DEPLOY NEW LANE NODE DRAWERS */}
      {/* ========================================================================= */}
      <AnimatePresence>
        {showDeployDrawer && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/80 backdrop-blur-md z-[120] flex items-center justify-center p-4"
            onClick={(e) => {
              if (e.target === e.currentTarget) setShowDeployDrawer(false);
            }}
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              className="glass p-8 rounded-[40px] border border-white/10 w-full max-w-md shadow-2xl relative"
            >
              <div className="flex justify-between items-center mb-8">
                 <div>
                    <h2 className="text-2xl font-black uppercase tracking-tighter text-white">Deploy Node</h2>
                    <p className="text-xs text-blue-400 font-bold tracking-widest uppercase">Central Grid Expansion</p>
                 </div>
                 <button onClick={() => setShowDeployDrawer(false)} className="p-2 hover:bg-white/5 rounded-full text-slate-400 hover:text-white">✕</button>
              </div>

              <div className="space-y-6">
                <div>
                  <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2">Assign Node Number</label>
                  <input
                    type="number"
                    value={deployLaneNumber}
                    onChange={(e) => setDeployLaneNumber(e.target.value)}
                    placeholder="Enter Unique Lane Number (e.g. 5)"
                    className="w-full bg-black/60 border border-white/5 p-5 rounded-2xl text-white focus:border-blue-500 transition-all font-black text-xl text-center"
                  />
                </div>

                <div className="bg-blue-500/5 p-5 rounded-3xl border border-blue-500/10 text-xs text-slate-400 leading-relaxed text-center font-mono">
                  🚨 This operation will sync with the central database and spin up automatic neural camera transceivers. 
                </div>

                <button
                  onClick={() => triggerDeployNode(deployLaneNumber)}
                  className="w-full py-5 bg-gradient-to-r from-blue-600 to-indigo-500 text-white rounded-3xl font-black text-sm uppercase tracking-widest shadow-xl shadow-blue-500/30 transition-all"
                >
                  DECREE DEPLOYMENT
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ========================================================================= */}
      {/* 🛑 DECOMMISSION/CLOSE CONFIRMATION POPUP */}
      {/* ========================================================================= */}
      <AnimatePresence>
        {toggleConfirmLane && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/85 backdrop-blur-md z-[120] flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              className="glass p-8 rounded-[40px] border border-orange-500/30 w-full max-w-md shadow-2xl relative text-center"
            >
              <span className="text-4xl block mb-4 animate-bounce">🚨</span>
              <h3 className="text-xl font-black text-white uppercase tracking-tighter mb-2">Decommission Lane Node {toggleConfirmLane.lane_number}?</h3>
              <p className="text-xs text-slate-400 font-bold leading-relaxed mb-6">
                This will trigger gate barrier closures, freeze live vehicle simulations, and flag this route as offline on the central control map.
              </p>

              <div className="flex gap-4">
                <button
                  onClick={() => setToggleConfirmLane(null)}
                  className="flex-1 py-4 bg-white/5 hover:bg-white/10 text-slate-300 font-bold uppercase text-xs rounded-2xl transition-colors border border-white/5"
                >
                  Cancel
                </button>
                <button
                  onClick={() => triggerToggleStatus(toggleConfirmLane)}
                  className="flex-1 py-4 bg-orange-600 hover:bg-orange-500 text-white font-black uppercase text-xs rounded-2xl transition-colors shadow-lg shadow-orange-500/20"
                >
                  Decommission Route
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ========================================================================= */}
      {/* 🗑 DELETION WARNING SYSTEM MODAL */}
      {/* ========================================================================= */}
      <AnimatePresence>
        {deletingLane && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/85 backdrop-blur-md z-[120] flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              className="glass p-8 rounded-[40px] border border-red-500/40 w-full max-w-md shadow-2xl relative text-center"
            >
              <div className="absolute top-0 left-1/2 -translate-x-1/2 w-32 h-[3px] bg-red-500 shadow-[0_0_15px_rgba(239,68,68,0.5)] animate-pulse" />
              
              <span className="text-4xl block mb-4 animate-bounce">⚠️</span>
              <h3 className="text-xl font-black text-white uppercase tracking-tighter mb-2">Delete Lane Node {deletingLane.lane_number}?</h3>
              <p className="text-xs text-slate-400 font-bold leading-relaxed mb-6">
                Deleting this node will remove all associated database records, statistics, and transaction logs on the central SQL database. This operation is non-reversible!
              </p>

              <div className="flex gap-4">
                <button
                  onClick={() => setDeletingLane(null)}
                  className="flex-1 py-4 bg-white/5 hover:bg-white/10 text-slate-300 font-bold uppercase text-xs rounded-2xl transition-colors border border-white/5"
                >
                  Cancel
                </button>
                <button
                  onClick={triggerDeleteLane}
                  className="flex-1 py-4 bg-red-600 hover:bg-red-500 text-white font-black uppercase text-xs rounded-2xl transition-colors shadow-lg shadow-red-500/20"
                >
                  Confirm Purge
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}

