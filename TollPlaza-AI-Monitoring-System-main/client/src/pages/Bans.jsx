import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import api from '../api/axios';
import { toast } from 'react-hot-toast';

export default function Bans() {
  const [bans, setBans] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState({ vehicle_id: '', ban_reason: '', ban_days: 7 });

  useEffect(() => { fetchData(); }, []);

  const fetchData = async () => {
    try {
      const [bRes, vRes] = await Promise.all([api.get('/bans'), api.get('/vehicles')]);
      setBans(bRes.data);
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
      await api.post('/bans', formData);
      toast.success('Vehicle banned successfully');
      setShowModal(false);
      setFormData({ vehicle_id: '', ban_reason: '', ban_days: 7 });
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to ban vehicle');
    }
  };

  const handleUnban = async (id) => {
    try {
      await api.delete(`/bans/${id}`);
      toast.success('Vehicle unbanned successfully');
      fetchData();
    } catch (err) {
      toast.error('Failed to unban vehicle');
    }
  };

  if (loading) return <div className="flex items-center justify-center min-h-screen text-white">Loading...</div>;

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="p-8">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-4xl font-bold text-white">Temporary Ban System</h1>
        <button onClick={() => setShowModal(true)} className="px-6 py-3 bg-orange-600 hover:bg-orange-700 rounded-xl text-white font-semibold">
          + Ban Vehicle
        </button>
      </div>

      <div className="glass p-6 rounded-2xl overflow-x-auto">
        <table className="w-full text-left">
          <thead>
            <tr className="border-b border-slate-700">
              <th className="p-4 text-slate-300">Vehicle</th>
              <th className="p-4 text-slate-300">Type</th>
              <th className="p-4 text-slate-300">Reason</th>
              <th className="p-4 text-slate-300">Ban End</th>
              <th className="p-4 text-slate-300">Status</th>
              <th className="p-4 text-slate-300">Actions</th>
            </tr>
          </thead>
          <tbody>
            {bans.map((ban) => (
              <tr key={ban.id} className="border-b border-slate-800 hover:bg-slate-800/30">
                <td className="p-4 text-white font-semibold">{ban.vehicle_number}</td>
                <td className="p-4 text-slate-300">{ban.vehicle_type}</td>
                <td className="p-4 text-slate-400">{ban.ban_reason}</td>
                <td className="p-4 text-slate-400">{new Date(ban.ban_end).toLocaleDateString()}</td>
                <td className="p-4">
                  <span className={`px-3 py-1 rounded-full text-xs ${new Date(ban.ban_end) > new Date() ? 'bg-red-500/20 text-red-400' : 'bg-green-500/20 text-green-400'}`}>
                    {new Date(ban.ban_end) > new Date() ? 'Active' : 'Expired'}
                  </span>
                </td>
                <td className="p-4">
                  <button onClick={() => handleUnban(ban.id)} className="px-4 py-2 bg-green-500/20 text-green-400 rounded-lg hover:bg-green-500/30">
                    Unban
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={() => setShowModal(false)}>
          <div className="glass-premium p-8 rounded-2xl w-96" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-2xl font-bold text-white mb-6">Ban Vehicle</h2>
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
                <label className="block text-slate-300 mb-2">Reason</label>
                <textarea required value={formData.ban_reason} onChange={(e) => setFormData({...formData, ban_reason: e.target.value})}
                  className="w-full p-3 bg-slate-800/50 border border-slate-700 rounded-lg text-white" rows="3" placeholder="Enter ban reason" />
              </div>
              <div>
                <label className="block text-slate-300 mb-2">Duration (Days)</label>
                <input required type="number" value={formData.ban_days} onChange={(e) => setFormData({...formData, ban_days: e.target.value})}
                  className="w-full p-3 bg-slate-800/50 border border-slate-700 rounded-lg text-white" min="1" />
              </div>
              <div className="flex gap-4 mt-6">
                <button type="submit" className="flex-1 py-3 bg-orange-600 hover:bg-orange-700 rounded-lg text-white font-semibold">Ban Vehicle</button>
                <button type="button" onClick={() => setShowModal(false)} className="flex-1 py-3 bg-slate-700 hover:bg-slate-600 rounded-lg text-white">Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </motion.div>
  );
}
