import { motion } from 'framer-motion'
import { useState, useEffect } from 'react'

const WEATHER_DATA = [
  { temp: 32, condition: 'Sunny', icon: '☀️', humidity: 45, visibility: '10km', wind: '12 km/h' },
  { temp: 28, condition: 'Rainy', icon: '🌧️', humidity: 85, visibility: '4km', wind: '25 km/h' },
  { temp: 30, condition: 'Cloudy', icon: '☁️', humidity: 60, visibility: '8km', wind: '15 km/h' },
  { temp: 25, condition: 'Foggy', icon: '🌫️', humidity: 95, visibility: '1km', wind: '5 km/h' },
]

const TRAFFIC_TIPS = {
  Sunny: 'Clear roads. Expected high traffic volume.',
  Rainy: 'Slippery roads. Reduce speed. Increased congestion.',
  Cloudy: 'Moderate traffic conditions. Normal flow expected.',
  Foggy: 'Low visibility. Deploy additional warning signs.',
}

export default function WeatherWidget() {
  const [weather, setWeather] = useState(WEATHER_DATA[0])
  const [index, setIndex] = useState(0)

  useEffect(() => {
    const interval = setInterval(() => {
      setIndex(prev => (prev + 1) % WEATHER_DATA.length)
      setWeather(WEATHER_DATA[(index + 1) % WEATHER_DATA.length])
    }, 10000)
    return () => clearInterval(interval)
  }, [index])

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ scale: 1.02 }}
      className="glass-premium p-6 rounded-2xl relative overflow-hidden"
    >
      <div className="absolute inset-0 bg-gradient-to-br from-blue-500/5 to-cyan-500/5" />

      <div className="relative z-10">
        <div className="flex justify-between items-start mb-4">
          <div>
            <h3 className="text-lg font-bold">🌦️ Weather Station</h3>
            <p className="text-sm text-slate-400">Smart Highway Sensor</p>
          </div>
          <motion.div
            animate={{ rotate: [0, 10, -10, 0] }}
            transition={{ duration: 2, repeat: Infinity }}
            className="text-4xl"
          >
            {weather.icon}
          </motion.div>
        </div>

        <div className="text-center my-4">
          <motion.div
            key={weather.temp}
            initial={{ scale: 0.5, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="text-5xl font-bold text-white"
          >
            {weather.temp}°C
          </motion.div>
          <p className="text-slate-300 mt-1">{weather.condition}</p>
        </div>

        <div className="grid grid-cols-2 gap-3 text-sm">
          <div className="bg-slate-800/30 p-2 rounded-lg">
            <p className="text-slate-500 text-sm">Humidity</p>
            <p className="text-blue-400 font-bold">{weather.humidity}%</p>
          </div>
          <div className="bg-slate-800/30 p-2 rounded-lg">
            <p className="text-slate-500 text-sm">Visibility</p>
            <p className="text-green-400 font-bold">{weather.visibility}</p>
          </div>
          <div className="bg-slate-800/30 p-2 rounded-lg">
            <p className="text-slate-500 text-sm">Wind</p>
            <p className="text-purple-400 font-bold">{weather.wind}</p>
          </div>
          <div className="bg-slate-800/30 p-2 rounded-lg">
            <p className="text-slate-500 text-sm">Road</p>
            <p className="text-yellow-400 font-bold">
              {weather.temp > 30 ? 'Hot' : weather.temp > 25 ? 'Normal' : 'Cool'}
            </p>
          </div>
        </div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 }}
          className="mt-4 p-3 bg-slate-800/30 rounded-lg"
        >
          <p className="text-sm text-slate-400">
            💡 {TRAFFIC_TIPS[weather.condition]}
          </p>
        </motion.div>
      </div>
    </motion.div>
  )
}
