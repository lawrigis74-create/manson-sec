// src/pages/IncidentManagement.jsx
import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { AlertTriangle, Eye, CheckCircle, XCircle } from 'lucide-react';
import axios from 'axios';

const IncidentManagement = () => {
  const { user, token } = useAuth();
  const [incidents, setIncidents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedIncident, setSelectedIncident] = useState(null);

  const fetchAllIncidents = async () => {
    try {
      const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5001';
      const response = await axios.get(`${API_BASE}/api/incidents`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setIncidents(response.data.incidents || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAllIncidents();
  }, []);

  const updateStatus = async (id, newStatus) => {
    try {
      const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5001';
      await axios.patch(`${API_BASE}/api/incidents/${id}/status`, 
        { status: newStatus },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      fetchAllIncidents(); // Refresh list
      alert(`Incident marked as ${newStatus}`);
    } catch (err) {
      alert("Failed to update status");
    }
  };

  if (loading) return <div className="py-20 text-center">Loading incidents...</div>;

  return (
    <div className="min-h-screen p-6 text-white bg-gradient-to-br from-gray-950 to-black">
      <div className="mx-auto max-w-7xl">
        <div className="flex items-center gap-4 mb-10">
          <AlertTriangle className="w-10 h-10 text-red-500" />
          <h1 className="text-4xl font-bold">Incident Management</h1>
        </div>

        <div className="overflow-hidden bg-gray-900 border border-gray-700 rounded-3xl">
          <table className="w-full">
            <thead className="bg-gray-800">
              <tr>
                <th className="px-6 py-5 text-left">Title</th>
                <th className="px-6 py-5 text-left">Reported By</th>
                <th className="px-6 py-5 text-left">Location</th>
                <th className="px-6 py-5 text-left">Date</th>
                <th className="px-6 py-5 text-left">Status</th>
                <th className="px-6 py-5 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-800">
              {incidents.map((incident) => (
                <tr key={incident.id} className="hover:bg-gray-800/50">
                  <td className="px-6 py-5 font-medium">{incident.title}</td>
                  <td className="px-6 py-5">{incident.reported_by_name || 'Unknown'}</td>
                  <td className="px-6 py-5 text-gray-400">{incident.location}</td>
                  <td className="px-6 py-5 text-sm">{new Date(incident.incident_date).toLocaleDateString()}</td>
                  <td className="px-6 py-5">
                    <span className={`px-4 py-1 rounded-full text-xs ${
                      incident.status === 'resolved' ? 'bg-green-500/20 text-green-400' :
                      incident.status === 'rejected' ? 'bg-red-500/20 text-red-400' :
                      'bg-yellow-500/20 text-yellow-400'
                    }`}>
                      {incident.status || 'pending'}
                    </span>
                  </td>
                  <td className="px-6 py-5 text-center">
                    <button 
                      onClick={() => setSelectedIncident(incident)}
                      className="mr-4 text-blue-400 hover:text-blue-300"
                    >
                      <Eye size={20} />
                    </button>
                    <button 
                      onClick={() => updateStatus(incident.id, 'resolved')}
                      className="mr-3 text-green-400 hover:text-green-300"
                    >
                      <CheckCircle size={20} />
                    </button>
                    <button 
                      onClick={() => updateStatus(incident.id, 'rejected')}
                      className="text-red-400 hover:text-red-300"
                    >
                      <XCircle size={20} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default IncidentManagement;