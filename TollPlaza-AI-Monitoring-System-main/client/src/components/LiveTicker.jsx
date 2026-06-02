import { motion } from 'framer-motion'

export default function LiveTicker() {
  const events = [
    "🚀 SYSTEM ONLINE: All sectors operational",
    "🚗 VEHICLE DETECTED: Lane 1 - Toyota Camry [KA-01-MH-1234]",
    "💰 TRANSACTION SUCCESS: ₹60 processed for RFID-9921",
    "⚠️ ALERT: Speeding detected in Lane 4 - 120km/h",
    "🛣️ LANE STATUS: Lane 3 switched to AUTO-PASS mode",
    "📸 ANPR UPDATE: Plate recognized in Sector 7",
    "🔋 POWER SAVER: Secondary lighting active",
    "🧠 AI FLOW: Traffic prediction accuracy 98.4%",
    "🚨 BLACKLIST: Vehicle 4412 flagged in proximity"
  ]

  return (
    <div className="fixed bottom-0 left-0 right-0 bg-blue-900/20 backdrop-blur-md border-t border-blue-500/30 h-10 z-50 overflow-hidden flex items-center">
      <div className="bg-blue-600 px-4 h-full flex items-center z-10 skew-x-[-20deg] ml-[-10px]">
        <span className="font-bold text-xs uppercase tracking-tighter skew-x-[20deg]">Live Feed</span>
      </div>
      <div className="flex-1 overflow-hidden">
        <div className="ticker-content flex items-center gap-12 text-blue-300 text-xs font-mono">
          {[...events, ...events].map((event, i) => (
            <span key={i} className="flex items-center gap-2">
              <span className="w-1 h-1 bg-blue-500 rounded-full" />
              {event}
            </span>
          ))}
        </div>
      </div>
      <div className="bg-slate-900 px-4 h-full flex items-center z-10 skew-x-[20deg] mr-[-10px]">
        <span className="text-[10px] text-slate-400 skew-x-[-20deg]">{new Date().toLocaleDateString()}</span>
      </div>
    </div>
  )
}
