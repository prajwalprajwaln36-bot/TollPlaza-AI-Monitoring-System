import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Chart, registerables } from 'chart.js'
import { Bar, Line, Doughnut } from 'react-chartjs-2'
import api from '../api/axios'
import { toast } from 'react-hot-toast'

Chart.register(...registerables)

export default function TrafficPrediction() {
  const [predictions, setPredictions] = useState([])
  const [analytics, setAnalytics] = useState(null)
  const [lanes, setLanes] = useState([])

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    try {
      const [predRes, analyticsRes, lanesRes] = await Promise.all([
        api.get('/traffic/predictions'),
        api.get('/traffic/analytics'),
        api.get('/toll-lanes')
      ])
      setPredictions(predRes.data)
      setAnalytics(analyticsRes.data)
      setLanes(lanesRes.data)
    } catch (err) {
      console.error('Failed to fetch data', err)
    }
  }

  const generatePrediction = async (laneId) => {
    try {
      await api.post('/traffic/predict', { lane_id: laneId })
      toast.success('Prediction generated!')
      fetchData()
    } catch (err) {
      console.error('Failed to generate prediction', err)
    }
  }

  const hourlyData = analytics ? {
    labels: analytics.hourlyFlow.map(h => `${h.hour}:00`),
    datasets: [{
      label: 'Vehicles/Hour',
      data: analytics.hourlyFlow.map(h => h.count),
      borderColor: '#3b82f6',
      backgroundColor: 'rgba(59, 130, 246, 0.1)',
      fill: true
    }]
  } : null

  const laneFlowData = analytics ? {
    labels: analytics.laneFlow.map(l => `Lane ${l.lane_number}`),
    datasets: [{
      data: analytics.laneFlow.map(l => l.count),
      backgroundColor: ['#3b82f6', '#8b5cf6', '#10b981', '#f59e0b']
    }]
  } : null

  const getFlowColor = (flow) => {
    switch(flow) {
      case 'low': return 'text-green-400'
      case 'medium': return 'text-yellow-400'
      case 'high': return 'text-orange-400'
      case 'jammed': return 'text-red-400'
      default: return 'text-slate-400'
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="p-8"
    >
      <h1 className="text-3xl font-bold gradient-text mb-8">🧠 Smart Traffic Prediction</h1>

      {/* Prediction Cards */}
      <div className="grid grid-cols-4 gap-6 mb-8">
        {lanes.map((lane, i) => (
          <motion.div
            key={lane.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            whileHover={{ scale: 1.02 }}
            className="glass p-6 rounded-2xl"
          >
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-bold">Lane {lane.lane_number}</h3>
              <span className={`px-2 py-1 rounded text-xs ${getFlowColor(lane.traffic_flow)}`}>
                {lane.traffic_flow.toUpperCase()}
              </span>
            </div>
            <div className="mb-4">
              <div className="flex justify-between text-sm mb-1">
                <span className="text-slate-400">Prediction Score</span>
                <span className="text-blue-400 font-bold">{lane.prediction_score}%</span>
              </div>
              <div className="h-2 bg-slate-700 rounded-full overflow-hidden">
                <motion.div
                  className="h-full bg-gradient-to-r from-blue-500 to-purple-500"
                  initial={{ width: 0 }}
                  animate={{ width: `${lane.prediction_score}%` }}
                  transition={{ duration: 1 }}
                />
              </div>
            </div>
            <button
              onClick={() => generatePrediction(lane.id)}
              className="w-full py-2 bg-blue-600/20 text-blue-400 rounded-lg hover:bg-blue-600/30 text-sm"
            >
              🔮 Predict
            </button>
          </motion.div>
        ))}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-2 gap-6 mb-8">
        <div className="glass p-6 rounded-2xl">
          <h3 className="text-lg font-semibold mb-4">Hourly Traffic Flow</h3>
          {hourlyData && <Line data={hourlyData} options={{
            responsive: true,
            plugins: { legend: { labels: { color: '#f8fafc' } } },
            scales: {
              x: { ticks: { color: '#94a3b8' }, grid: { color: 'rgba(148, 163, 184, 0.1)' } },
              y: { ticks: { color: '#94a3b8' }, grid: { color: 'rgba(148, 163, 184, 0.1)' } }
            }
          }} />}
        </div>
        <div className="glass p-6 rounded-2xl">
          <h3 className="text-lg font-semibold mb-4">Traffic by Lane</h3>
          {laneFlowData && <Doughnut data={laneFlowData} options={{
            responsive: true,
            plugins: { legend: { labels: { color: '#f8fafc' } } }
          }} />}
        </div>
      </div>

      {/* Predictions Table */}
      <div className="glass rounded-2xl overflow-hidden">
        <div className="p-6 border-b border-slate-700">
          <h3 className="text-lg font-semibold">AI Predictions Log</h3>
        </div>
        <table className="w-full">
          <thead className="bg-slate-800/50">
            <tr>
              {['Lane', 'Predicted Flow', 'Confidence', 'Time', 'Actual'].map(h => (
                <th key={h} className="px-6 py-4 text-left text-sm font-semibold">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {predictions.map((pred, i) => (
              <motion.tr
                key={pred.id}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: i * 0.05 }}
                className="border-t border-slate-700 hover:bg-slate-800/30"
              >
                <td className="px-6 py-4">Lane {pred.lane_number}</td>
                <td className="px-6 py-4">
                  <span className={`px-2 py-1 rounded text-xs ${getFlowColor(pred.predicted_flow)}`}>
                    {pred.predicted_flow}
                  </span>
                </td>
                <td className="px-6 py-4">
                  <div className="flex items-center gap-2">
                    <div className="h-1.5 flex-1 bg-slate-700 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-blue-500"
                        style={{ width: `${pred.confidence_score}%` }}
                      />
                    </div>
                    <span className="text-xs text-slate-400">{pred.confidence_score}%</span>
                  </div>
                </td>
                <td className="px-6 py-4 text-sm text-slate-400">
                  {new Date(pred.predicted_time).toLocaleString()}
                </td>
                <td className="px-6 py-4">
                  {pred.actual_flow ? (
                    <span className={getFlowColor(pred.actual_flow)}>{pred.actual_flow}</span>
                  ) : (
                    <span className="text-slate-500">Pending...</span>
                  )}
                </td>
              </motion.tr>
            ))}
          </tbody>
        </table>
      </div>
    </motion.div>
  )
}
