import { useState } from 'react'
import { motion, AnimatePrescence } from 'framer-motion'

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
  const [messages, setMessages] = useState([
    { role: 'ai', text: '🤖 Hello! I am your AI Smart Highway Assistant. How can I help you today?' }
  ])
  const [input, setInput] = useState('')

  const handleSend = () => {
    if (!input.trim()) return
    const userMsg = { role: 'user', text: input }
    setMessages(prev => [...prev, userMsg])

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

    setTimeout(() => {
      setMessages(prev => [...prev, { role: 'ai', text: response }])
    }, 500)

    setInput('')
  }

  return (
    <>
      {/* Chat Bubble */}
      <motion.button
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.9 }}
        onClick={() => setIsOpen(!isOpen)}
        className="fixed bottom-6 left-6 z-50 w-16 h-16 rounded-full bg-gradient-to-r from-purple-600 to-pink-600 text-white text-2xl shadow-lg shadow-purple-500/30 flex items-center justify-center"
      >
        🤖
      </motion.button>

      {/* Chat Panel */}
      <AnimatePrescence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, x: -50, scale: 0.9 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: -50, scale: 0.9 }}
            className="fixed bottom-24 left-6 w-96 glass-premium rounded-2xl z-50 overflow-hidden"
          >
            {/* Header */}
            <div className="p-4 border-b border-slate-700/50 flex justify-between items-center">
              <div className="flex items-center gap-3">
                <motion.div
                  animate={{ rotate: [0, 360] }}
                  transition={{ duration: 3, repeat: Infinity, ease: 'linear' }}
                  className="text-2xl"
                >
                  🤖
                </motion.div>
                <div>
                  <h3 className="font-bold text-sm">AI Assistant</h3>
                  <p className="text-sm text-slate-400">Smart Highway AI</p>
                </div>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="text-slate-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            {/* Messages */}
            <div className="h-80 overflow-y-auto p-4 space-y-3">
              {messages.map((msg, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div className={`max-w-[80%] p-3 rounded-2xl text-sm ${
                    msg.role === 'user'
                      ? 'bg-blue-600 text-white rounded-br-none'
                      : 'bg-slate-700/50 text-slate-200 rounded-bl-none'
                  }`}>
                    {msg.text}
                  </div>
                </motion.div>
              ))}
            </div>

            {/* Quick Questions */}
            <div className="p-3 border-t border-slate-700/50 flex flex-wrap gap-2">
              {['Revenue?', 'Traffic?', 'Alerts?', 'Vehicles?'].map(q => (
                <button
                  key={q}
                  onClick={() => {
                    setInput(q)
                    setTimeout(handleSend, 100)
                  }}
                  className="px-3 py-1 bg-slate-700/50 hover:bg-slate-600/50 rounded-full text-sm"
                >
                  {q}
                </button>
              ))}
            </div>

            {/* Input */}
            <div className="p-3 border-t border-slate-700/50 flex gap-2">
              <input
                type="text"
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyPress={e => e.key === 'Enter' && handleSend()}
                placeholder="Ask AI assistant..."
                className="flex-1 p-2 bg-slate-800/50 border border-slate-700 rounded-lg text-sm focus:outline-none focus:border-blue-500"
              />
              <motion.button
                whileTap={{ scale: 0.9 }}
                onClick={handleSend}
                className="px-4 py-2 bg-gradient-to-r from-blue-600 to-purple-600 rounded-lg text-sm"
              >
                Send
              </motion.button>
            </div>
          </motion.div>
        )}
      </AnimatePrescence>
    </>
  )
}
