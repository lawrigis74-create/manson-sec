// src/pages/ClientsList.jsx
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Building2, Search, Eye, Edit2, Trash2, UserPlus, RefreshCw 
} from 'lucide-react';
import axios from 'axios';
import { useAuth } from '../../context/AuthContext';
import endpoints from '../../config/api';   // ← Import your api config

const ClientsList = () => {
  const { token } = useAuth();
  const navigate = useNavigate();

  const [clients, setClients] = useState([]);
  const [filteredClients, setFilteredClients] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Common axios config with auth token
  const getAuthConfig = () => ({
    headers: { Authorization: `Bearer ${token}` }
  });

  // Fetch all clients using centralized endpoint
  const fetchClients = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await axios.get(endpoints.clients.list, getAuthConfig());
      
      const clientsData = Array.isArray(response.data) ? response.data : [];
      
      setClients(clientsData);
      setFilteredClients(clientsData);
    } catch (err) {
      console.error("Error fetching clients:", err);
      
      const errorMsg = err.response?.status === 404 
        ? "Clients endpoint not found. Check your backend routes."
        : err.response?.data?.message || "Failed to load clients. Please try again.";
      
      setError(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchClients();
  }, []);

  // Search functionality
  useEffect(() => {
    const filtered = clients.filter(client =>
      client?.company_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      client?.contact_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      client?.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      client?.property_location?.toLowerCase().includes(searchTerm.toLowerCase())
    );
    setFilteredClients(filtered);
  }, [searchTerm, clients]);

  const handleDelete = async (site_id) => {
    if (!window.confirm("Are you sure you want to delete this client?")) return;

    try {
      await axios.delete(`${endpoints.clients.list}/${site_id}`, getAuthConfig());
      alert("Client deleted successfully");
      fetchClients(); // Refresh the list
    } catch (err) {
      console.error(err);
      alert(err.response?.data?.message || "Failed to delete client");
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen text-white bg-gray-950">
        <div className="text-center">
          <div className="w-12 h-12 mx-auto mb-4 border-4 rounded-full animate-spin border-emerald-500 border-t-transparent"></div>
          <p>Loading clients...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen p-6 text-white bg-gradient-to-br from-gray-950 via-gray-900 to-black">
      <div className="mx-auto max-w-7xl">
        {/* Header */}
        <div className="flex items-center justify-between mb-10">
          <div>
            <div className="flex items-center gap-4">
              <Building2 className="w-10 h-10 text-emerald-400" />
              <h1 className="text-4xl font-bold">Clients Management</h1>
            </div>
            <p className="mt-2 text-gray-400">Total Clients: {filteredClients.length}</p>
          </div>

          <div className="flex gap-4">
            <button
              onClick={fetchClients}
              className="flex items-center gap-2 px-5 py-3 font-medium transition border border-gray-700 rounded-2xl hover:bg-gray-800"
            >
              <RefreshCw size={20} />
              Refresh
            </button>

            <button
              onClick={() => navigate('/client-register')}
              className="flex items-center gap-3 px-6 py-4 font-semibold transition bg-emerald-600 hover:bg-emerald-700 rounded-2xl"
            >
              <UserPlus size={24} />
              Register New Client
            </button>
          </div>
        </div>

        {/* Search Bar */}
        <div className="mb-8">
          <div className="relative max-w-md">
            <Search className="absolute text-gray-400 -translate-y-1/2 left-4 top-1/2" size={20} />
            <input
              type="text"
              placeholder="Search by company, contact, email or location..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full py-4 pl-12 pr-4 bg-gray-900 border border-gray-700 rounded-2xl focus:border-emerald-500 focus:outline-none"
            />
          </div>
        </div>

        {/* Error Message */}
        {error && (
          <div className="flex items-center justify-between p-4 mb-6 text-red-200 border border-red-700 bg-red-900/50 rounded-2xl">
            <span>{error}</span>
            <button
              onClick={fetchClients}
              className="px-4 py-2 text-sm font-medium transition rounded-xl hover:bg-red-800"
            >
              Retry
            </button>
          </div>
        )}

        {/* Clients Table */}
        <div className="overflow-hidden bg-gray-900 border border-gray-800 rounded-3xl">
          <table className="w-full">
            <thead className="bg-gray-800">
              <tr>
                <th className="px-6 py-5 text-left">Site ID</th>
                <th className="px-6 py-5 text-left">Company Name</th>
                <th className="px-6 py-5 text-left">Contact Person</th>
                <th className="px-6 py-5 text-left">Email</th>
                <th className="px-6 py-5 text-left">Phone</th>
                <th className="px-6 py-5 text-left">Property Location</th>
                <th className="px-6 py-5 text-left">Status</th>
                <th className="px-6 py-5 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-800">
              {filteredClients.length > 0 ? (
                filteredClients.map((client) => (
                  <tr key={client.site_id} className="transition hover:bg-gray-800/50">
                    <td className="px-6 py-5 font-mono text-emerald-400">{client.site_id}</td>
                    <td className="px-6 py-5 font-medium">{client.company_name}</td>
                    <td className="px-6 py-5">{client.contact_name}</td>
                    <td className="px-6 py-5 text-gray-300">{client.email}</td>
                    <td className="px-6 py-5">{client.phone || client.primary_phone || '—'}</td>
                    <td className="max-w-xs px-6 py-5 text-gray-400 truncate">
                      {client.property_location || '—'}
                    </td>
                    <td className="px-6 py-5">
                      <span className={`px-4 py-1 rounded-full text-xs font-medium ${
                        client.status?.toLowerCase() === 'active' 
                          ? 'bg-green-500/20 text-green-400' 
                          : 'bg-red-500/20 text-red-400'
                      }`}>
                        {client.status || 'Active'}
                      </span>
                    </td>
                    <td className="px-6 py-5">
                      <div className="flex justify-center gap-3">
                        <button onClick={() => alert(`View details for ${client.company_name}`)} className="p-2 transition rounded-lg hover:bg-gray-700">
                          <Eye size={18} />
                        </button>
                        <button onClick={() => alert(`Edit ${client.company_name}`)} className="p-2 transition rounded-lg hover:bg-gray-700">
                          <Edit2 size={18} />
                        </button>
                        <button 
                          onClick={() => handleDelete(client.site_id)}
                          className="p-2 text-red-400 transition rounded-lg hover:bg-red-900/50"
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="8" className="px-6 py-20 text-center text-gray-500">
                    {searchTerm ? "No clients found matching your search." : "No clients found yet."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default ClientsList;