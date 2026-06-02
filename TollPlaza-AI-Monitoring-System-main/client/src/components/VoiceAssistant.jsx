import { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { toast } from 'react-hot-toast'

const VOICE_ALERTS = [
  { trigger: 'vehicle', message: 'Vehicle detected at entry lane.' },
  { trigger: 'payment', message: 'Payment successful. Thank you.' },
  { trigger: 'emergency', message: 'Emergency vehicle detected. Opening lane.' },
  { trigger: 'congestion', message: 'Lane congestion detected. Please reroute.' },
  { trigger: 'alert', message: 'Security alert triggered. Please check cameras.' },
]

export default function VoiceAssistant() {
  const [isOpen, setIsOpen] = useState(false)
  const [isMuted, setIsMuted] = useState(false)
  const [isSpeaking, setIsSpeaking] = useState(false)
  const [isListening, setIsListening] = useState(false)
  const [lastMessage, setLastMessage] = useState('')
  const synthRef = useRef(window.speechSynthesis)
  const recognitionRef = useRef(null)

  useEffect(() => {
    // Initialize Speech Recognition
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
    if (SpeechRecognition) {
      recognitionRef.current = new SpeechRecognition()
      recognitionRef.current.continuous = false
      recognitionRef.current.interimResults = false
      recognitionRef.current.lang = 'en-US'

      recognitionRef.current.onstart = () => setIsListening(true)
      recognitionRef.current.onend = () => setIsListening(false)
      recognitionRef.current.onresult = (event) => {
        const command = event.results[0][0].transcript.toLowerCase()
        handleVoiceCommand(command)
      }
    }
  }, [])

  const handleVoiceCommand = (command) => {
    toast(`Voice Command: "${command}"`, { icon: '🎙️' })
    
    if (command.includes('status') || command.includes('report')) {
      speak('All systems are operational. Traffic flow is normal at 42 vehicles per hour.')
    } else if (command.includes('emergency') || command.includes('alert')) {
      speak('Warning. Emergency protocols initiated. Standing by for authorization.')
    } else if (command.includes('lane') || command.includes('gate')) {
      speak('Lanes 1, 2, and 4 are currently open. Lane 3 is undergoing maintenance.')
    } else if (command.includes('revenue') || command.includes('money')) {
      speak('Total revenue for current shift is 5,240 rupees.')
    } else {
      speak("I didn't quite catch that. Try saying status, emergency, or lane check.")
    }
  }

  const toggleListening = () => {
    if (isListening) {
      recognitionRef.current?.stop()
    } else {
      recognitionRef.current?.start()
    }
  }

  const speak = (text) => {
    if (isMuted || !synthRef.current) return
    synthRef.current.cancel()
    const utterance = new SpeechSynthesisUtterance(text)
    utterance.rate = 1.0
    utterance.pitch = 0.8
    utterance.volume = 0.8
    utterance.onstart = () => setIsSpeaking(true)
    utterance.onend = () => setIsSpeaking(false)
    synthRef.current.speak(utterance)
  }

  const triggerAlert = (type) => {
    const alert = VOICE_ALERTS.find(a => a.trigger === type)
    if (alert) {
      setLastMessage(alert.message)
      speak(alert.message)
    }
  }

  useEffect(() => {
    window.__voiceAssistant = { triggerAlert }
    return () => { delete window.__voiceAssistant }
  }, [isMuted])

  return (
    <>
      <motion.div
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        className="fixed bottom-6 right-6 z-50"
      >
        <motion.button
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
          onClick={() => setIsOpen(!isOpen)}
          className={`w-16 h-16 rounded-full bg-gradient-to-r ${
            isListening ? 'from-red-600 to-pink-600 animate-pulse' : 'from-blue-600 to-purple-600'
          } text-white text-2xl shadow-lg flex items-center justify-center border-2 border-white/20`}
        >
          {isListening ? '🎙️' : isSpeaking ? '🔊' : '🤖'}
        </motion.button>
      </motion.div>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.9, filter: 'blur(10px)' }}
            animate={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}
            exit={{ opacity: 0, y: 50, scale: 0.9, filter: 'blur(10px)' }}
            className="fixed bottom-24 right-6 w-80 glass-premium rounded-2xl z-50 overflow-hidden border-blue-500/20 shadow-2xl"
          >
            {/* Header */}
            <div className="p-4 border-b border-white/10 bg-blue-600/10 flex justify-between items-center">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-blue-500/20 flex items-center justify-center text-xl">🤖</div>
                <div>
                  <h3 className="font-bold text-sm">SENTINEL VOICE</h3>
                  <p className="text-[10px] text-blue-400 uppercase font-bold tracking-tighter">AI Link Active</p>
                </div>
              </div>
              <button
                onClick={() => setIsMuted(!isMuted)}
                className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest ${
                  isMuted ? 'bg-red-500/20 text-red-400' : 'bg-green-500/20 text-green-400'
                }`}
              >
                {isMuted ? 'MUTED' : 'VOICE ON'}
              </button>
            </div>

            {/* Visualizer Mockup */}
            <div className="p-6 flex justify-center items-center gap-1 h-24 bg-black/40">
              {[...Array(8)].map((_, i) => (
                <motion.div
                  key={i}
                  animate={{ 
                    height: isSpeaking || isListening ? [10, 40, 10] : 10,
                    backgroundColor: isListening ? '#ef4444' : '#3b82f6'
                  }}
                  transition={{ 
                    duration: 0.5, 
                    repeat: Infinity, 
                    delay: i * 0.1 
                  }}
                  className="w-1.5 rounded-full"
                />
              ))}
            </div>

            {/* Quick Actions */}
            <div className="p-4 space-y-3">
              <button
                onClick={toggleListening}
                className={`w-full py-3 rounded-xl font-bold text-sm transition-all flex items-center justify-center gap-2 ${
                  isListening 
                    ? 'bg-red-600 shadow-[0_0_20px_rgba(239,68,68,0.4)]' 
                    : 'bg-blue-600 hover:bg-blue-500'
                }`}
              >
                {isListening ? '🔴 LISTENING...' : '🎙️ START VOICE COMMAND'}
              </button>
              
              <div className="grid grid-cols-2 gap-2">
                <button onClick={() => speak('Status check. All systems nominal.')} className="p-2 bg-white/5 hover:bg-white/10 rounded-lg text-[10px] font-bold uppercase">Status Check</button>
                <button onClick={() => speak('Warning. Unauthorized access attempt in Sector 4.')} className="p-2 bg-white/5 hover:bg-white/10 rounded-lg text-[10px] font-bold uppercase text-red-400">Mock Alert</button>
              </div>
            </div>

            <div className="p-4 border-t border-white/5 bg-black/20 text-center">
              <p className="text-[10px] text-slate-500 italic">Try: "System Status" or "Lane Report"</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
