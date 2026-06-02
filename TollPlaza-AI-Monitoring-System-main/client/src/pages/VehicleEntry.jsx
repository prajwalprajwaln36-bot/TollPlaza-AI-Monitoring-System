import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import api from '../api/axios';
import { toast } from 'react-hot-toast';

export default function VehicleEntry() {
  const [entries, setEntries] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [lanes, setLanes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState({ vehicle_id: '', lane_id: '' });

  useEffect(() => { fetchData(); }, []);

  const fetchData = async () => {
    try {
      const [entriesRes, vehiclesRes, lanesRes] = await Promise.all([
        api.get('/vehicle-entries'),
        api.get('/vehicles'),
        api.get('/toll-lanes')
      ]);
      setEntries(entriesRes.data);
      setVehicles(vehiclesRes.data);
      setLanes(lanesRes.data.filter(l => l.status === 'open'));
      setLoading(false);
    } catch (err) {
      toast.error('Failed to fetch data');
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/vehicle-entries', formData);
      toast.success(`Entry ${res.data.entry_status}: ${res.data.message}`);
      setShowModal(false);
      setFormData({ vehicle_id: '', lane_id: '' });
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Entry failed');
    }
  };

  if (loading) return <div className="flex items-center justify-center min-h-screen text-white">Loading...</div>;

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="p-8">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-4xl font-bold text-white">Vehicle Entry Management</h1>
        <button onClick={() => setShowModal(true)} className="px-6 py-3 bg-blue-600 hover:bg-blue-700 rounded-xl text-white font-semibold">
          + New Entry
        </button>
      </div>

      <div className="grid grid-cols-4 gap-6 mb-8">
        {[
          { label: 'Total Entries', value: entries.length, color: 'blue' },
          { label: 'Approved', value: entries.filter(e => e.entry_status === 'approved').length, color: 'green' },
          { label: 'Denied', value: entries.filter(e => e.entry_status === 'denied').length, color: 'red' },
          { label: 'Blacklisted', value: entries.filter(e => e.entry_status === 'blacklisted').length, color: 'orange' }
        ].map((stat, i) => (
          <div key={i} className="glass-premium p-6 rounded-2xl">
            <div className="text-3xl font-bold text-white">{stat.value}</div>
            <div className="text-slate-400 mt-1">{stat.label}</div>
          </div>
        ))}
      </div>

      <div className="glass p-6 rounded-2xl overflow-x-auto">
        <table className="w-full text-left">
          <thead>
            <tr className="border-b border-slate-700">
              <th className="p-4 text-slate-300">Vehicle</th>
              <th className="p-4 text-slate-300">Type</th>
              <th className="p-4 text-slate-300">Lane</th>
              <th className="p-4 text-slate-300">Entry Time</th>
              <th className="p-4 text-slate-300">Status</th>
            </tr>
          </thead>
          <tbody>
            {entries.map((entry) => (
              <tr key={entry.id} className="border-b border-slate-800">
                <td className="p-4 text-white font-semibold">{entry.vehicle_number}</td>
                <td className="p-4 text-slate-300">{entry.vehicle_type}</td>
                <td className="p-4 text-slate-300">Lane {entry.lane_number}</td>
                <td className="p-4 text-slate-400">{new Date(entry.entry_time).toLocaleString()}</td>
                <td className="p-4">
                  <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                    entry.entry_status === 'approved' ? 'text-green-400 bg-green-500/20' :
                    entry.entry_status === 'denied' ? 'text-red-400 bg-red-500/20' :
                    entry.entry_status === 'blacklisted' ? 'text-red-600 bg-red-600/20' :
                    'text-yellow-400 bg-yellow-500/20'
                  }`}>
                    {entry.entry_status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </motion.div>
  );
}
