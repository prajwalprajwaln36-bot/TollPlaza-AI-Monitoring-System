import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'

const AI_RESPONSES = {
  'revenue': 'Current total revenue is ₹5,240. Daily average is ₹2,100. Peak hours are 8-10 AM and 5-7 PM.',
  'traffic': '4 lanes operational. Current flow: Lane 1-High, Lane 2-Medium, Lane 3-Closed, Lane 4-High. 347 vehicles today.',
  'alerts': '3 active alerts. 1 critical speeding alert. 2 resolved today. ANPR system functioning normally.',
  'vehicles': '87 vehicles registered. 4 emergency vehicles with auto-pass. 72 private vehicles, 11 commercial.',
  'lanes': 'Lane 1: Open (High flow). Lane 2: Open (Medium). Lane 3: Closed (Maintenance). Lane 4: Open (High).',
  'default': 'I am your AI Smart Highway Assistant. Ask me about revenue, traffic, alerts, vehicles, or lanes.'
}

export default function AIChatbot() {
  const [isOpen, setIsOpen] = useState(false)
  const [isTyping, setIsTyping] = useState(false)
  const [messages, setMessages] = useState([
    { role: 'ai', text: '🤖 Hello! I am your AI Smart Highway Assistant. How can I help you today?' }
  ])
  const [input, setInput] = useState('')

  const handleSend = () => {
    if (!input.trim() || isTyping) return
    const userMsg = { role: 'user', text: input }
    setMessages(prev => [...prev, userMsg])
    setInput('')
    setIsTyping(true)

    let response = AI_RESPONSES['default']
    const lowerInput = input.toLowerCase()

    if (lowerInput.includes('revenue') || lowerInput.includes('money') || lowerInput.includes('income')) {
      response = AI_RESPONSES['revenue']
    } else if (lowerInput.includes('traffic') || lowerInput.includes('lane') || lowerInput.includes('flow')) {
      response = AI_RESPONSES['traffic']
    } else if (lowerInput.includes('alert') || lowerInput.includes('warning') || lowerInput.includes('danger')) {
      response = AI_RESPONSES['alerts']
    } else if (lowerInput.includes('vehicle') || lowerInput.includes('car') || lowerInput.includes('truck')) {
      response = AI_RESPONSES['vehicles']
    } else if (lowerInput.includes('lane') || lowerInput.includes('gate') || lowerInput.includes('toll')) {
      response = AI_RESPONSES['lanes']
    }

    const thinkingDelay = Math.random() * 1000 + 1000
    setTimeout(() => {
      setIsTyping(false)
      setMessages(prev => [...prev, { role: 'ai', text: response }])
    }, thinkingDelay)
  }

  return (
    <>
      {/* Chat Bubble */}
      <motion.button
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        whileHover={{ scale: 1.1, rotate: 10 }}
        whileTap={{ scale: 0.9 }}
        onClick={() => setIsOpen(!isOpen)}
        className="fixed bottom-6 left-6 z-50 w-16 h-16 rounded-full bg-gradient-to-r from-blue-600 to-purple-600 text-white text-2xl shadow-[0_0_20px_rgba(59,130,246,0.5)] flex items-center justify-center border border-white/20"
      >
        <motion.div
          animate={{ y: [0, -3, 0] }}
          transition={{ duration: 2, repeat: Infinity }}
        >
          🤖
        </motion.div>
      </motion.button>

      {/* Chat Panel */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, x: -50, scale: 0.9, filter: 'blur(10px)' }}
            animate={{ opacity: 1, x: 0, scale: 1, filter: 'blur(0px)' }}
            exit={{ opacity: 0, x: -50, scale: 0.9, filter: 'blur(10px)' }}
            className="fixed bottom-24 left-6 w-96 glass-premium rounded-2xl z-50 overflow-hidden shadow-[0_0_50px_rgba(0,0,0,0.5)] border-blue-500/20"
          >
            {/* Header */}
            <div className="p-4 border-b border-white/10 bg-blue-600/10 flex justify-between items-center">
              <div className="flex items-center gap-3">
                <div className="relative">
                  <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ duration: 8, repeat: Infinity, ease: 'linear' }}
                    className="w-10 h-10 rounded-full border-2 border-dashed border-blue-400 flex items-center justify-center"
                  >
                    🤖
                  </motion.div>
                  <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-[#0a0e1a]" />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-blue-100">SENTINEL AI</h3>
                  <p className="text-[10px] text-blue-400 uppercase tracking-widest font-bold">Protocol Active</p>
                </div>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="w-8 h-8 rounded-full hover:bg-white/10 flex items-center justify-center transition-colors"
              >
                ✕
              </button>
            </div>

            {/* Messages */}
            <div className="h-80 overflow-y-auto p-4 space-y-4 scrollbar-hide">
              {messages.map((msg, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 10, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div className={`max-w-[85%] p-3 rounded-2xl text-sm leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-blue-600 text-white rounded-br-none shadow-lg'
                      : 'bg-slate-800/80 text-slate-200 rounded-bl-none border border-white/5'
                  }`}>
                    {msg.text}
                  </div>
                </motion.div>
              ))}
              
              {isTyping && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="flex justify-start"
                >
                  <div className="bg-slate-800/80 p-3 rounded-2xl rounded-bl-none flex gap-1">
                    <motion.div animate={{ opacity: [0.3, 1, 0.3] }} transition={{ duration: 1, repeat: Infinity, delay: 0 }} className="w-1.5 h-1.5 bg-blue-400 rounded-full" />
                    <motion.div animate={{ opacity: [0.3, 1, 0.3] }} transition={{ duration: 1, repeat: Infinity, delay: 0.2 }} className="w-1.5 h-1.5 bg-blue-400 rounded-full" />
                    <motion.div animate={{ opacity: [0.3, 1, 0.3] }} transition={{ duration: 1, repeat: Infinity, delay: 0.4 }} className="w-1.5 h-1.5 bg-blue-400 rounded-full" />
                  </div>
                </motion.div>
              )}
            </div>

            {/* Quick Questions */}
            <div className="px-4 py-2 border-t border-white/5 flex flex-wrap gap-2 bg-black/20">
              {['Revenue?', 'Traffic?', 'Lanes?'].map(q => (
                <button
                  key={q}
                  onClick={() => {
                    setInput(q)
                    setTimeout(handleSend, 100)
                  }}
                  className="px-3 py-1 bg-blue-600/10 hover:bg-blue-600/30 border border-blue-500/20 rounded-full text-[10px] font-bold text-blue-300 uppercase tracking-tight transition-all"
                >
                  {q}
                </button>
              ))}
            </div>

            {/* Input */}
            <div className="p-4 border-t border-white/10 flex gap-2 bg-slate-900/50">
              <input
                type="text"
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyPress={e => e.key === 'Enter' && handleSend()}
                placeholder="Request intel..."
                className="flex-1 p-3 bg-slate-800/50 border border-white/10 rounded-xl text-sm focus:outline-none focus:border-blue-500 transition-all text-white placeholder-slate-500"
              />
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={handleSend}
                disabled={isTyping}
                className="px-4 py-3 bg-blue-600 hover:bg-blue-500 rounded-xl text-sm font-bold shadow-lg disabled:opacity-50"
              >
                SEND
              </motion.button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
