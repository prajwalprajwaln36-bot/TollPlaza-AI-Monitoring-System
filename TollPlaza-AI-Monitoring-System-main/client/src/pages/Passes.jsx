import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import api from '../api/axios';
import { toast } from 'react-hot-toast';

export default function Passes() {
  const [passes, setPasses] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState({ vehicle_id: '', pass_type: 'monthly', valid_days: 30 });

  useEffect(() => { fetchData(); }, []);

  const fetchData = async () => {
    try {
      const [pRes, vRes] = await Promise.all([api.get('/passes'), api.get('/vehicles')]);
      setPasses(pRes.data);
      setVehicles(vRes.data);
      setLoading(false);
    } catch (err) {
      toast.error('Failed to fetch data');
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.post('/passes', formData);
      toast.success('Pass issued successfully');
      setShowModal(false);
      setFormData({ vehicle_id: '', pass_type: 'monthly', valid_days: 30 });
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to issue pass');
    }
  };

  if (loading) return <div className="flex items-center justify-center min-h-screen text-white">Loading...</div>;

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="p-8">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-4xl font-bold text-white">Toll Pass Management</h1>
        <button onClick={() => setShowModal(true)} className="px-6 py-3 bg-purple-600 hover:bg-purple-700 rounded-xl text-white font-semibold">
          + Issue Pass
        </button>
      </div>

      <div className="grid grid-cols-5 gap-6 mb-8">
        {['daily', 'weekly', 'monthly', 'vip', 'emergency'].map((type, i) => (
          <div key={i} className="glass-premium p-4 rounded-xl text-center">
            <div className="text-2xl font-bold text-white">{passes.filter(p => p.pass_type === type && p.is_active).length}</div>
            <div className="text-slate-400 text-sm">{type.charAt(0).toUpperCase() + type.slice(1)} Passes</div>
          </div>
        ))}
      </div>

      <div className="glass p-6 rounded-2xl overflow-x-auto">
        <table className="w-full text-left">
          <thead>
            <tr className="border-b border-slate-700">
              <th className="p-4 text-slate-300">Vehicle</th>
              <th className="p-4 text-slate-300">Type</th>
              <th className="p-4 text-slate-300">Valid Until</th>
              <th className="p-4 text-slate-300">Fee</th>
              <th className="p-4 text-slate-300">Status</th>
            </tr>
          </thead>
          <tbody>
            {passes.map((pass) => (
              <tr key={pass.id} className="border-b border-slate-800 hover:bg-slate-800/30">
                <td className="p-4 text-white font-semibold">{pass.vehicle_number}</td>
                <td className="p-4 text-slate-300">{pass.pass_type}</td>
                <td className="p-4 text-slate-400">{new Date(pass.valid_until).toLocaleDateString()}</td>
                <td className="p-4 text-green-400">₹{pass.pass_fee}</td>
                <td className="p-4">
                  <span className={`px-3 py-1 rounded-full text-xs ${pass.is_active ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}>
                    {pass.is_active ? 'Active' : 'Expired'}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={() => setShowModal(false)}>
          <div className="glass-premium p-8 rounded-2xl w-96" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-2xl font-bold text-white mb-6">Issue New Pass</h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-slate-300 mb-2">Vehicle</label>
                <select required value={formData.vehicle_id} onChange={(e) => setFormData({...formData, vehicle_id: e.target.value})}
                  className="w-full p-3 bg-slate-800/50 border border-slate-700 rounded-lg text-white">
                  <option value="">Select Vehicle</option>
                  {vehicles.map(v => <option key={v.id} value={v.id}>{v.vehicle_number}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-slate-300 mb-2">Pass Type</label>
                <select value={formData.pass_type} onChange={(e) => setFormData({...formData, pass_type: e.target.value})}
                  className="w-full p-3 bg-slate-800/50 border border-slate-700 rounded-lg text-white">
                  <option value="daily">Daily</option>
                  <option value="weekly">Weekly</option>
                  <option value="monthly">Monthly</option>
                  <option value="vip">VIP</option>
                  <option value="emergency">Emergency</option>
                </select>
              </div>
              <div className="flex gap-4 mt-6">
                <button type="submit" className="flex-1 py-3 bg-purple-600 hover:bg-purple-700 rounded-lg text-white font-semibold">Issue Pass</button>
                <button type="button" onClick={() => setShowModal(false)} className="flex-1 py-3 bg-slate-700 hover:bg-slate-600 rounded-lg text-white">Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </motion.div>
  );
}
