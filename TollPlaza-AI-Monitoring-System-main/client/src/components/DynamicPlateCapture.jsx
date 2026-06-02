import React, { useEffect, useRef, useMemo } from 'react';
import { motion } from 'framer-motion';

/**
 * DynamicPlateCapture
 * Generates a realistic, unique ANPR OCR capture image on a canvas.
 * Includes noise, scanlines, lighting effects, and randomized camera artifacts.
 */
export default function DynamicPlateCapture({ plate, confidence, status, loading = false, frameId = null }) {
  const canvasRef = useRef(null);
  const displayFrameId = useMemo(
    () => frameId || `${plate || 'NA'}_${confidence || 0}`,
    [frameId, plate, confidence]
  );

  useEffect(() => {
    if (!plate) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;

    // Clear previous
    ctx.clearRect(0, 0, w, h);

    // 1. Draw Base Plate Background (Reflective Texture)
    const gradient = ctx.createLinearGradient(0, 0, w, h);
    gradient.addColorStop(0, '#e2e8f0'); // slate-200
    gradient.addColorStop(0.5, '#f8fafc'); // slate-50
    gradient.addColorStop(1, '#cbd5e1'); // slate-300
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, w, h);

    // 2. Add Metallic/Reflective Grain
    for (let i = 0; i < 2000; i++) {
      const x = Math.random() * w;
      const y = Math.random() * h;
      const opacity = Math.random() * 0.05;
      ctx.fillStyle = `rgba(0, 0, 0, ${opacity})`;
      ctx.fillRect(x, y, 1, 1);
    }

    // 3. Draw Plate Border
    ctx.strokeStyle = '#1e293b'; // slate-800
    ctx.lineWidth = 4;
    ctx.strokeRect(5, 5, w - 10, h - 10);

    // 4. Draw Plate Number (Dynamic Text)
    ctx.fillStyle = '#0f172a'; // slate-900
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    
    // Choose a bold, monospaced font
    ctx.font = 'bold 64px "Courier New", Courier, monospace';
    
    // Add slight shadow for depth
    ctx.shadowColor = 'rgba(0,0,0,0.3)';
    ctx.shadowBlur = 2;
    ctx.shadowOffsetX = 1;
    ctx.shadowOffsetY = 1;

    // Save state for rotation
    ctx.save();
    const angle = (Math.random() - 0.5) * 0.04; 
    ctx.translate(w/2, h/2);
    ctx.rotate(angle);
    ctx.fillText(plate.toUpperCase(), 0, 5);
    ctx.restore();

    // 5. Add Camera Artifacts: Scanlines
    ctx.shadowBlur = 0;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 0;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.03)';
    for (let i = 0; i < h; i += 3) {
      ctx.fillRect(0, i, w, 1);
    }

    // 6. Add Lens Flare / Light Glare
    const flare = ctx.createRadialGradient(
      Math.random() * w, Math.random() * h, 10,
      w / 2, h / 2, w
    );
    flare.addColorStop(0, 'rgba(255, 255, 255, 0.2)');
    flare.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = flare;
    ctx.fillRect(0, 0, w, h);

    // 7. Add "Intelligence" Overlays (Bounding Box corners)
    ctx.strokeStyle = status === 'blacklisted' ? '#ef4444' : status === 'mismatched' ? '#eab308' : '#22c55e';
    ctx.lineWidth = 2;
    const s = 20; // corner size
    // Top Left
    ctx.beginPath(); ctx.moveTo(10, 10 + s); ctx.lineTo(10, 10); ctx.lineTo(10 + s, 10); ctx.stroke();
    // Top Right
    ctx.beginPath(); ctx.moveTo(w - 10 - s, 10); ctx.lineTo(w - 10, 10); ctx.lineTo(w - 10, 10 + s); ctx.stroke();
    // Bottom Left
    ctx.beginPath(); ctx.moveTo(10, h - 10 - s); ctx.lineTo(10, h - 10); ctx.lineTo(10 + s, h - 10); ctx.stroke();
    // Bottom Right
    ctx.beginPath(); ctx.moveTo(w - 10 - s, h - 10); ctx.lineTo(w - 10, h - 10); ctx.lineTo(w - 10, h - 10 - s); ctx.stroke();

    // 8. Add Digital Noise Overlay
    try {
        const noiseData = ctx.createImageData(w, h);
        for (let i = 0; i < noiseData.data.length; i += 4) {
          const val = Math.random() * 20;
          noiseData.data[i] = val;
          noiseData.data[i+1] = val;
          noiseData.data[i+2] = val;
          noiseData.data[i+3] = 15; // low opacity noise
        }
        ctx.putImageData(noiseData, 0, 0);
    } catch(e) {
        console.warn("Noise overlay failed", e);
    }

  }, [plate, status]);

  if (!plate || loading) {
    return (
      <div className="w-full h-32 bg-slate-900 flex flex-col items-center justify-center border border-white/5 rounded-xl gap-2">
        {loading ? (
          <>
            <div className="w-8 h-8 border-2 border-blue-500/30 border-t-blue-400 rounded-full animate-spin" />
            <p className="text-[10px] font-black text-blue-400 uppercase tracking-widest">Processing OCR Frame...</p>
          </>
        ) : (
          <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">OCR IMAGE UNAVAILABLE</p>
        )}
      </div>
    );
  }

  return (
    <div className="relative group rounded-xl overflow-hidden border border-white/10 shadow-inner">
      <canvas 
        ref={canvasRef} 
        width={400} 
        height={150} 
        className="w-full h-32 object-cover block bg-slate-800"
      />
      
      {/* Holographic Overlays */}
      <div className="absolute inset-0 pointer-events-none bg-blue-500/5 mix-blend-overlay" />
      <div className="absolute inset-0 pointer-events-none opacity-20 bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.25)_50%),linear-gradient(90deg,rgba(255,0,0,0.06),rgba(0,255,0,0.02),rgba(0,0,255,0.06))] bg-[length:100%_2px,3px_100%]" />
      
      <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black p-2 flex justify-between items-end">
        <div>
          <p className="text-[10px] font-black text-blue-400 uppercase tracking-widest">OCR Intelligence Capture</p>
          <p className="text-[8px] text-slate-500 font-mono">FRAME_UUID: {displayFrameId.slice(-12).toUpperCase()}</p>
        </div>
        <div className="text-right">
          <p className="text-[10px] font-black text-green-400 uppercase tracking-tighter">CONFIDENCE: {confidence}%</p>
          <p className="text-[8px] text-slate-500 font-mono">LAT: 12.97 | LON: 77.59</p>
        </div>
      </div>

      {/* Animated Scan Sweep */}
      <motion.div 
        initial={{ top: '-100%' }}
        animate={{ top: '100%' }}
        transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
        className="absolute left-0 right-0 h-1 bg-blue-400/30 blur-[2px] z-10"
      />
    </div>
  );
}
