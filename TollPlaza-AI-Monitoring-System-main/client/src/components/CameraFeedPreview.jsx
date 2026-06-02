import { useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'

export default function CameraFeedPreview({
  detecting = false,
  scanPhase = 'idle',
  cameraLabel = 'Live Feed',
  detectedPlate = null,
  boundingBox = null,
  confidence = null
}) {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const w = canvas.width
    const h = canvas.height

    const draw = () => {
      ctx.clearRect(0, 0, w, h)

      const sky = ctx.createLinearGradient(0, 0, 0, h * 0.55)
      sky.addColorStop(0, '#0f172a')
      sky.addColorStop(1, '#1e293b')
      ctx.fillStyle = sky
      ctx.fillRect(0, 0, w, h)

      ctx.fillStyle = '#334155'
      ctx.fillRect(0, h * 0.55, w, h * 0.45)

      ctx.strokeStyle = '#475569'
      ctx.lineWidth = 2
      for (let i = 0; i < 8; i += 1) {
        const y = h * 0.62 + i * 18
        ctx.beginPath()
        ctx.moveTo(0, y)
        ctx.lineTo(w, y)
        ctx.stroke()
      }

      ctx.fillStyle = '#64748b'
      ctx.fillRect(w * 0.08, h * 0.42, w * 0.18, h * 0.13)
      ctx.fillRect(w * 0.72, h * 0.38, w * 0.2, h * 0.17)

      ctx.fillStyle = '#1e293b'
      ctx.fillRect(0, h * 0.72, w, h * 0.28)

      ctx.strokeStyle = '#fbbf24'
      ctx.setLineDash([18, 14])
      ctx.lineWidth = 3
      ctx.beginPath()
      ctx.moveTo(w * 0.5, h * 0.72)
      ctx.lineTo(w * 0.5, h)
      ctx.stroke()
      ctx.setLineDash([])

      const carX = w * 0.34
      const carY = h * 0.58
      ctx.fillStyle = detecting ? '#334155' : '#475569'
      ctx.fillRect(carX, carY, w * 0.32, h * 0.11)
      ctx.fillStyle = '#94a3b8'
      ctx.fillRect(carX + 12, carY - 16, w * 0.22, h * 0.08)

      if (detectedPlate) {
        const plateX = carX + w * 0.07
        const plateY = carY + h * 0.075
        ctx.fillStyle = '#f8fafc'
        ctx.fillRect(plateX, plateY, w * 0.18, h * 0.045)
        ctx.strokeStyle = '#0f172a'
        ctx.lineWidth = 2
        ctx.strokeRect(plateX, plateY, w * 0.18, h * 0.045)
        ctx.fillStyle = '#0f172a'
        ctx.font = 'bold 18px monospace'
        ctx.textAlign = 'center'
        ctx.fillText(detectedPlate, plateX + w * 0.09, plateY + h * 0.032)
      }

      for (let i = 0; i < 1200; i += 1) {
        const x = Math.random() * w
        const y = Math.random() * h
        ctx.fillStyle = `rgba(148, 163, 184, ${Math.random() * 0.08})`
        ctx.fillRect(x, y, 1, 1)
      }
    }

    draw()
    const interval = detecting ? setInterval(draw, 120) : null
    return () => {
      if (interval) clearInterval(interval)
    }
  }, [detecting, detectedPlate])

  const phaseLabel = {
    framing: 'Acquiring Frame',
    ocr: 'Running OCR Engine',
    matching: 'Matching Registry',
    idle: detecting ? 'Analyzing Frame...' : null
  }[scanPhase]

  return (
    <motion.div className="mt-6 aspect-video bg-slate-900 rounded-xl overflow-hidden relative border border-blue-500/30 group">
      <canvas ref={canvasRef} width={640} height={360} className="absolute inset-0 w-full h-full object-cover" />
      <div className="absolute inset-0 pointer-events-none opacity-[0.03] bg-[url('https://grainy-gradients.vercel.app/noise.svg')] animate-pulse" />
      <div className="absolute inset-0 cyber-grid opacity-20" />

      <div className="absolute top-2 left-2 flex items-center gap-2 z-20">
        <motion.div className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
        <span className="text-[10px] text-red-500 font-black uppercase tracking-tighter bg-black/50 px-2 py-0.5 rounded">
          {cameraLabel}
        </span>
      </div>

      <AnimatePresence>
        {detecting && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 z-10"
            >
              <div className="scanner-line h-1 bg-blue-400 shadow-[0_0_20px_#3b82f6]" />
            </motion.div>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 flex items-center justify-center bg-blue-500/10 z-10"
            >
              <div className="text-center space-y-2">
                <motion.div className="text-sm font-black text-blue-400 uppercase tracking-[0.35em] animate-pulse">
                  {phaseLabel || 'Analyzing Frame...'}
                </motion.div>
                <div className="w-48 h-1 bg-slate-800 rounded-full overflow-hidden mx-auto">
                  <motion.div
                    className="h-full bg-blue-500"
                    initial={{ width: '10%' }}
                    animate={{
                      width: scanPhase === 'framing' ? '35%' : scanPhase === 'ocr' ? '70%' : '95%'
                    }}
                    transition={{ duration: 0.4 }}
                  />
                </div>
              </div>
            </motion.div>
          </>
        )}

        {detectedPlate && !detecting && boundingBox && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            className="absolute border-2 border-green-500 z-20 shadow-[0_0_20px_rgba(34,197,94,0.5)]"
            style={{
              left: `${boundingBox.x}%`,
              top: `${boundingBox.y}%`,
              width: `${boundingBox.w}%`,
              height: `${boundingBox.h}%`
            }}
          >
            <div className="absolute -top-6 left-0 bg-green-500 text-[8px] font-black px-1 text-black whitespace-nowrap">
              PLATE_LOCATED {confidence ? `${confidence}%` : ''}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="absolute bottom-2 right-2 text-[10px] text-blue-400 font-mono bg-black/40 px-2 rounded z-20">
        {detectedPlate ? `PLATE: ${detectedPlate}` : 'SCAN READY'}
      </div>
    </motion.div>
  )
}
