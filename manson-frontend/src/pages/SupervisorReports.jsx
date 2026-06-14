// src/pages/SupervisorReports.jsx
import { useState, useEffect, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import axios from 'axios';
import { FileText, Download, ArrowLeft, AlertTriangle } from 'lucide-react';

const SupervisorReports = () => {
  const { user, token, logout } = useContext(AuthContext);
  const navigate = useNavigate();

  const [patrols, setPatrols] = useState([]);
  const [incidents, setIncidents] = useState([]);
  const [activeTab, setActiveTab] = useState('patrols');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const allowedRoles = ['Supervisor', 'Director', 'General_Manager'];

  // Access Control
  if (!user || !allowedRoles.includes(user.role)) {
    return (
      <div className="min-h-screen bg-gray-950 flex items-center justify-center text-white">
        <div className="text-center">
          <div className="text-6xl mb-4">🚫</div>
          <div className="text-3xl font-bold mb-2">Access Denied</div>
          <p className="text-gray-400">This page is restricted to Supervisors and above.</p>
        </div>
      </div>
    );
  }

  // Fetch Reports
  useEffect(() => {
    const fetchReports = async () => {
      try {
        const config = {
          headers: { Authorization: `Bearer ${token}` }
        };

        const [patrolRes, incidentRes] = await Promise.all([
          axios.get('http://localhost:5001/api/reports/patrols', config),
          axios.get('http://localhost:5001/api/reports/incidents', config)
        ]);

        setPatrols(patrolRes.data);
        setIncidents(incidentRes.data);
      } catch (err) {
        console.error('Failed to fetch reports:', err);
        setError('Failed to load reports. Please try again later.');
      } finally {
        setLoading(false);
      }
    };

    if (token) {
      fetchReports();
    } else {
      navigate('/login');
    }
  }, [token, navigate]);

  // Export to CSV
  const exportCSV = (type) => {
    const data = type === 'patrols' ? patrols : incidents;
    if (data.length === 0) return;

    const headers = Object.keys(data[0]).join(',');
    const csvRows = data.map(row => Object.values(row).join(','));
    const csvContent = [headers, ...csvRows].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${type}_report_${new Date().toISOString().slice(0,10)}.csv`;
    link.click();
    window.URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-950 flex items-center justify-center text-white">
        <div className="text-xl">Loading reports...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-950 text-white p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex justify-between items-center mb-10">
          <div className="flex items-center gap-4">
            <button
              onClick={() => navigate('/dashboard')}
              className="flex items-center gap-2 text-gray-400 hover:text-white transition-colors"
            >
              <ArrowLeft size={24} />
              Back to Dashboard
            </button>
            <div>
              <h1 className="text-4xl font-bold flex items-center gap-3">
                📊 Supervisor Reports
              </h1>
              <p className="text-gray-400 mt-1">Real-time patrol and incident overview</p>
            </div>
          </div>

          <button
            onClick={logout}
            className="text-red-400 hover:text-red-500 transition-colors"
          >
            Logout
          </button>
        </div>

        {error && (
          <div className="bg-red-900/30 border border-red-700 p-4 rounded-2xl mb-8">
            {error}
          </div>
        )}

        {/* Tabs */}
        <div className="flex gap-2 mb-8 border-b border-gray-800 pb-1">
          <button
            onClick={() => setActiveTab('patrols')}
            className={`px-8 py-4 font-semibold rounded-t-2xl transition-all ${
              activeTab === 'patrols' 
                ? 'bg-emerald-600 text-white' 
                : 'bg-gray-800 hover:bg-gray-700 text-gray-300'
            }`}
          >
            📋 Patrol Checklists
          </button>
          <button
            onClick={() => setActiveTab('incidents')}
            className={`px-8 py-4 font-semibold rounded-t-2xl transition-all ${
              activeTab === 'incidents' 
                ? 'bg-red-600 text-white' 
                : 'bg-gray-800 hover:bg-gray-700 text-gray-300'
            }`}
          >
            🚨 Incidents
          </button>
        </div>

        {/* Patrols Tab */}
        {activeTab === 'patrols' && (
          <div>
            <div className="flex justify-end mb-6">
              <button
                onClick={() => exportCSV('patrols')}
                className="flex items-center gap-3 bg-green-600 hover:bg-green-700 px-6 py-3 rounded-2xl font-medium transition-all"
              >
                <Download size={20} />
                Export Patrols CSV
              </button>
            </div>

            <div className="bg-gray-900 rounded-3xl overflow-hidden">
              <table className="w-full">
                <thead className="bg-gray-800">
                  <tr>
                    <th className="p-6 text-left">Guard</th>
                    <th className="p-6 text-left">Site</th>
                    <th className="p-6 text-left">Time</th>
                    <th className="p-6 text-left">Checklist</th>
                    <th className="p-6 text-left">Notes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-800">
                  {patrols.length === 0 ? (
                    <tr>
                      <td colSpan="5" className="p-12 text-center text-gray-500">
                        No patrol records found.
                      </td>
                    </tr>
                  ) : (
                    patrols.map((p) => (
                      <tr key={p.patrol_id} className="hover:bg-gray-800/50 transition-colors">
                        <td className="p-6 font-medium">{p.guard_name}</td>
                        <td className="p-6">{p.client_name}</td>
                        <td className="p-6 text-sm text-gray-400">
                          {new Date(p.timestamp).toLocaleString()}
                        </td>
                        <td className="p-6 text-sm">
                          {p.checklist && typeof p.checklist === 'string' 
                            ? Object.entries(JSON.parse(p.checklist)).map(([k, v]) => (
                                <div key={k} className="text-xs">
                                  {k}: {v ? '✅' : '❌'}
                                </div>
                              ))
                            : '—'}
                        </td>
                        <td className="p-6 text-sm text-gray-400">{p.notes || '—'}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Incidents Tab */}
        {activeTab === 'incidents' && (
          <div>
            <div className="flex justify-end mb-6">
              <button
                onClick={() => exportCSV('incidents')}
                className="flex items-center gap-3 bg-green-600 hover:bg-green-700 px-6 py-3 rounded-2xl font-medium transition-all"
              >
                <Download size={20} />
                Export Incidents CSV
              </button>
            </div>

            <div className="bg-gray-900 rounded-3xl overflow-hidden">
              <table className="w-full">
                <thead className="bg-gray-800">
                  <tr>
                    <th className="p-6 text-left">Reported By</th>
                    <th className="p-6 text-left">Site</th>
                    <th className="p-6 text-left">Type</th>
                    <th className="p-6 text-left">Description</th>
                    <th className="p-6 text-left">Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-800">
                  {incidents.length === 0 ? (
                    <tr>
                      <td colSpan="5" className="p-12 text-center text-gray-500">
                        No incidents reported yet.
                      </td>
                    </tr>
                  ) : (
                    incidents.map((i) => (
                      <tr key={i.incident_id} className="hover:bg-gray-800/50 transition-colors">
                        <td className="p-6">{i.reported_by}</td>
                        <td className="p-6">{i.client_name}</td>
                        <td className="p-6">
                          <span className="bg-red-900 text-red-300 px-4 py-1 rounded-full text-xs">
                            {i.incident_type}
                          </span>
                        </td>
                        <td className="p-6 text-sm">{i.description}</td>
                        <td className="p-6 text-sm text-gray-400">
                          {new Date(i.reported_at).toLocaleString()}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default SupervisorReports;