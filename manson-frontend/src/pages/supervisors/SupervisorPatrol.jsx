// SupervisorPatrol.jsx
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { FaMapMarkerAlt, FaCheckCircle, FaSearch, FaSync } from 'react-icons/fa';

const API_ROOT = 'http://localhost:5001/api';

const SupervisorPatrol = () => {
  const navigate = useNavigate();

  const [patrols, setPatrols] = useState([]);
  const [sites, setSites] = useState([]);
  const [guards, setGuards] = useState([]);
  const [filteredGuards, setFilteredGuards] = useState([]);

  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterSite, setFilterSite] = useState('');

  const [formData, setFormData] = useState({
    site_id: '',
    staff_id: '',
    visit_time: new Date().toISOString().slice(0, 16),
    description: '',
    guard_approved: false,
    image: null,
  });

  // Helper function to dynamically build headers with your auth token
  const getAuthHeaders = (extraHeaders = {}) => {
    // Attempting to retrieve token from localStorage (adjust key name if yours is different, e.g., 'jwtToken' or 'userToken')
    const token = localStorage.getItem('token') || localStorage.getItem('jwtToken'); 
    
    return {
      headers: {
        ...extraHeaders,
        ...(token ? { 'Authorization': `Bearer ${token}` } : {})
      }
    };
  };

  // Fetch with updated authorization handling
  useEffect(() => {
    fetchSites();
    fetchGuards();
    fetchPatrols();
  }, []);

  const fetchSites = async () => {
    try {
      const res = await axios.get(`${API_ROOT}/sites`, getAuthHeaders());
      setSites(res.data);
    } catch (err) {
      console.error("Sites fetch failed", err);
      setSites([]); 
    }
  };

  const fetchGuards = async () => {
    try {
      const res = await axios.get(`${API_ROOT}/guards`, getAuthHeaders());
      setGuards(res.data);
    } catch (err) {
      console.error("Guards fetch failed", err);
      setGuards([]);
    }
  };

  const fetchPatrols = async () => {
    setLoading(true);
    try {
      // FALLBACK CHECK: Try fetching from /patrols, fall back to singular /patrol if needed
      let res;
      try {
        res = await axios.get(`${API_ROOT}/patrols`, getAuthHeaders());
      } catch (firstErr) {
        if (firstErr.response && firstErr.response.status === 404) {
          console.warn("Plural /patrols returned 404, attempting singular /patrol fallback...");
          res = await axios.get(`${API_ROOT}/patrol`, getAuthHeaders());
        } else {
          throw firstErr;
        }
      }
      setPatrols(res.data);
    } catch (err) {
      console.error("Patrols fetch failed", err);
      setPatrols([]);
    }
    setLoading(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    const form = new FormData();
    form.append('site_id', formData.site_id);
    form.append('staff_id', formData.staff_id);
    form.append('visit_time', formData.visit_time);
    form.append('description', formData.description);
    form.append('guard_approved', formData.guard_approved);

    if (formData.image) form.append('image', formData.image);

    try {
      // POST Request using headers configured for file upload AND authentication token
      try {
        await axios.post(`${API_ROOT}/patrols`, form, getAuthHeaders({ 'Content-Type': 'multipart/form-data' }));
      } catch (postErr) {
        if (postErr.response && postErr.response.status === 404) {
          await axios.post(`${API_ROOT}/patrol`, form, getAuthHeaders({ 'Content-Type': 'multipart/form-data' }));
        } else {
          throw postErr;
        }
      }
      
      alert('✅ Patrol logged successfully!');
      fetchPatrols();
      resetForm();
    } catch (err) {
      console.error(err);
      alert('❌ Failed to submit. Check server console or token authorization status.');
    }
    setLoading(false);
  };

  const resetForm = () => {
    setFormData({
      site_id: '',
      staff_id: '',
      visit_time: new Date().toISOString().slice(0, 16),
      description: '',
      guard_approved: false,
      image: null,
    });
  };

  const openChecklist = (patrolId) => {
    navigate(`/guard-checklist/${patrolId}`);
  };

  const filteredPatrols = patrols.filter(p => 
    (!searchTerm || 
      (p.staff_id && String(p.staff_id).toLowerCase().includes(searchTerm.toLowerCase())) ||
      (p.description && p.description.toLowerCase().includes(searchTerm.toLowerCase()))) &&
    (!filterSite || String(p.site_id) === filterSite)
  );

  return (
    <div className="min-h-screen bg-[#f6f8f7] text-green-800 p-6">
      <div className="mx-auto max-w-7xl">
        <div className="flex items-center justify-between mb-8">
          <h1 className="flex items-center gap-3 text-4xl font-bold text-green-800">
            <FaMapMarkerAlt className="text-green-700" />
            Supervisor Patrol Register
          </h1>
          <button onClick={fetchPatrols} className="flex items-center gap-2 px-5 py-2 text-white bg-green-700 rounded-xl hover:bg-green-800">
            <FaSync /> Refresh
          </button>
        </div>

        {/* Form */}
        <div className="p-8 mb-10 bg-white border border-green-100 shadow-lg rounded-3xl">
          <h2 className="mb-6 text-2xl font-semibold text-green-800">Log New Patrol Visit</h2>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div>
                <label className="block mb-1 text-sm font-medium text-green-700">Site</label>
                <select className="w-full px-4 py-3 border border-green-200 rounded-2xl focus:ring-green-600" 
                  value={formData.site_id} onChange={(e) => setFormData({ ...formData, site_id: e.target.value, staff_id: '' })} required>
                  <option value="">Select Site</option>
                  {sites.map(site => (
                    <option key={site.site_id} value={site.site_id}>
                      {site.site_id} - {site.site_name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block mb-1 text-sm font-medium text-green-700">Guard on Duty</label>
                <select className="w-full px-4 py-3 border border-green-200 rounded-2xl focus:ring-green-600" 
                  value={formData.staff_id} onChange={(e) => setFormData({ ...formData, staff_id: e.target.value })} disabled={!formData.site_id} required>
                  <option value="">Select Guard</option>
                  {filteredGuards.map(guard => (
                    <option key={guard.id} value={guard.id}>
                      {guard.id} - {guard.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block mb-1 text-sm font-medium text-green-700">Visit Time</label>
                <input type="datetime-local" className="w-full px-4 py-3 border border-green-200 rounded-2xl focus:ring-green-600" 
                  value={formData.visit_time} onChange={(e) => setFormData({ ...formData, visit_time: e.target.value })} />
              </div>

              <div className="flex items-center pt-8">
                <label className="flex items-center gap-3 cursor-pointer">
                  <input type="checkbox" checked={formData.guard_approved} onChange={(e) => setFormData({ ...formData, guard_approved: e.target.checked })} className="w-5 h-5 accent-green-600" />
                  <span className="font-medium">Guard Approved</span>
                </label>
              </div>
            </div>

            <div>
              <label className="block mb-1 text-sm font-medium text-green-700">Description / Observations</label>
              <textarea rows={4} className="w-full px-4 py-3 border border-green-200 rounded-2xl focus:ring-green-600" 
                placeholder="All clear. Guard was professional..." value={formData.description} 
                onChange={(e) => setFormData({ ...formData, description: e.target.value })} />
            </div>

            <div>
              <label className="block mb-2 text-sm font-medium text-green-700">Attach Photo (Optional)</label>
              <input type="file" accept="image/*" onChange={(e) => setFormData({ ...formData, image: e.target.files[0] })} 
                className="block w-full text-sm text-green-700 file:mr-4 file:py-3 file:px-6 file:rounded-2xl file:bg-green-50" />
            </div>

            <button type="submit" disabled={loading} className="w-full py-4 text-lg font-bold text-white bg-green-700 hover:bg-green-800 rounded-2xl disabled:opacity-70">
              <FaCheckCircle className="inline mr-2" />
              {loading ? 'Submitting...' : 'Submit Patrol Log'}
            </button>
          </form>
        </div>

        {/* History Table */}
        <div className="overflow-hidden bg-white border border-green-100 shadow-lg rounded-3xl">
          <div className="flex items-center justify-between p-6 border-b bg-green-50">
            <h2 className="text-2xl font-semibold text-green-800">Patrol History</h2>
            <div className="flex gap-3">
              <input type="text" placeholder="Search..." className="py-2 pl-10 pr-4 border border-green-200 rounded-xl" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-green-50">
                <tr>
                  <th className="px-6 py-4 text-left">Time</th>
                  <th className="px-6 py-4 text-left">Site</th>
                  <th className="px-6 py-4 text-left">Guard</th>
                  <th className="px-6 py-4 text-left">Description</th>
                  <th className="px-6 py-4 text-left">Status</th>
                  <th className="px-6 py-4 text-center">Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredPatrols.length === 0 ? (
                  <tr><td colSpan="6" className="py-12 text-center text-green-700">No records yet</td></tr>
                ) : (
                  filteredPatrols.map(p => (
                    <tr key={p.id} className="border-t hover:bg-green-50">
                      <td className="px-6 py-4">{new Date(p.visit_time || p.report_time).toLocaleString()}</td>
                      <td className="px-6 py-4">{p.site_id}</td>
                      <td className="px-6 py-4">{p.staff_id || p.user_id}</td>
                      <td className="px-6 py-4">{p.description || p.notes}</td>
                      <td className="px-6 py-4">
                        <span className="px-3 py-1 text-sm text-green-700 bg-green-100 rounded-full">Pending</span>
                      </td>
                      <td className="px-6 py-4 text-center">
                        <button onClick={() => openChecklist(p.id)} className="px-5 py-2 text-white bg-green-700 rounded-xl hover:bg-green-800">Checklist</button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SupervisorPatrol;