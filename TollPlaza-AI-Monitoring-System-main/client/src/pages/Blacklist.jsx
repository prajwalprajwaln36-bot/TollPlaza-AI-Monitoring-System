import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import api from '../api/axios';
import { toast } from 'react-hot-toast';

export default function Blacklist() {
  const [blacklist, setBlacklist] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState({ vehicle_id: '', reason: '' });

  useEffect(() => { fetchData(); }, []);

  const fetchData = async () => {
    try {
      const [blRes, vRes] = await Promise.all([
        api.get('/blacklist'),
        api.get('/vehicles')
      ]);
      setBlacklist(blRes.data);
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
      await api.post('/blacklist', formData);
      toast.success('Vehicle blacklisted successfully');
      setShowModal(false);
      setFormData({ vehicle_id: '', reason: '' });
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to blacklist');
    }
  };

  const handleRemove = async (id) => {
    try {
      await api.delete(`/blacklist/${id}`);
      toast.success('Vehicle removed from blacklist');
      fetchData();
    } catch (err) {
      toast.error('Failed to remove from blacklist');
    }
  };

  if (loading) return <div className="flex items-center justify-center min-h-screen text-white">Loading...</div>;

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="p-8">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-4xl font-bold text-white">Blacklist Management</h1>
        <button onClick={() => setShowModal(true)} className="px-6 py-3 bg-red-600 hover:bg-red-700 rounded-xl text-white font-semibold">
          + Blacklist Vehicle
        </button>
      </div>

      <div className="glass p-6 rounded-2xl overflow-x-auto">
        <table className="w-full text-left">
          <thead>
            <tr className="border-b border-slate-700">
              <th className="p-4 text-slate-300">Vehicle</th>
              <th className="p-4 text-slate-300">Type</th>
              <th className="p-4 text-slate-300">Reason</th>
              <th className="p-4 text-slate-300">Date</th>
              <th className="p-4 text-slate-300">Actions</th>
            </tr>
          </thead>
          <tbody>
            {blacklist.map((item) => (
              <tr key={item.id} className="border-b border-slate-800 hover:bg-slate-800/30">
                <td className="p-4 text-white font-semibold">{item.vehicle_number}</td>
                <td className="p-4 text-slate-300">{item.vehicle_type}</td>
                <td className="p-4 text-slate-400">{item.reason}</td>
                <td className="p-4 text-slate-400">{new Date(item.blacklist_date).toLocaleDateString()}</td>
                <td className="p-4">
                  <button onClick={() => handleRemove(item.id)} className="px-4 py-2 bg-red-500/20 text-red-400 rounded-lg hover:bg-red-500/30">
                    Remove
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
            <h2 className="text-2xl font-bold text-white mb-6">Blacklist Vehicle</h2>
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
                <textarea required value={formData.reason} onChange={(e) => setFormData({...formData, reason: e.target.value})}
                  className="w-full p-3 bg-slate-800/50 border border-slate-700 rounded-lg text-white" rows="3" />
              </div>
              <div className="flex gap-4 mt-6">
                <button type="submit" className="flex-1 py-3 bg-red-600 hover:bg-red-700 rounded-lg text-white font-semibold">Blacklist</button>
                <button type="button" onClick={() => setShowModal(false)} className="flex-1 py-3 bg-slate-700 hover:bg-slate-600 rounded-lg text-white">Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </motion.div>
  );
}
