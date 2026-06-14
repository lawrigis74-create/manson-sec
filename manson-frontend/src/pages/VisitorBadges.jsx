// src/pages/VisitorBadges.jsx
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ArrowLeft, Printer, Search } from 'lucide-react';
import axios from 'axios';

const api = axios.create({
  baseURL: 'http://localhost:5001/api',
});

const VisitorBadges = () => {
  const { user, isLoading: authLoading, isAuthenticated, token } = useAuth();
  const navigate = useNavigate();

  const userRole = user?.role?.toLowerCase() || '';

  const [badges, setBadges] = useState([]);
  const [filteredBadges, setFilteredBadges] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [error, setError] = useState('');

  // Add token to requests
  api.interceptors.request.use((config) => {
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
  });

  const allowedRoles = ['director', 'receptionist', 'admin', 'supervisor', 'accountant', 'hr'];

  if (authLoading) {
    return <div className="flex items-center justify-center min-h-screen bg-[#f6f8f7]">Loading...</div>;
  }

  if (!isAuthenticated || !allowedRoles.includes(userRole)) {
    return <div className="flex items-center justify-center min-h-screen bg-[#f6f8f7]">Access Denied</div>;
  }

  useEffect(() => {
    const fetchBadges = async () => {
      try {
        setLoading(true);
        const res = await api.get('/visitor-badges/badges');
        const data = res.data.data || res.data;
        setBadges(data);
        setFilteredBadges(data);
      } catch (err) {
        console.error(err);
        setError(err.response?.data?.message || 'Failed to load badges');
      } finally {
        setLoading(false);
      }
    };

    fetchBadges();
  }, []);

  // Search Filter
  useEffect(() => {
    let result = [...badges];
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      result = result.filter(b => 
        b.visitor_name?.toLowerCase().includes(term) || 
        b.host?.toLowerCase().includes(term) ||
        b.badge_id?.toLowerCase().includes(term)
      );
    }
    setFilteredBadges(result);
  }, [searchTerm, badges]);

  return (
    <div className="min-h-screen bg-[#f6f8f7] text-green-800 pb-12">
      <div className="max-w-6xl mx-auto px-6 pt-10">
        <div className="flex justify-between items-center mb-10">
          <button onClick={() => navigate('/dashboard')} className="flex items-center gap-2 px-6 py-3 bg-green-700 text-white rounded-2xl hover:bg-green-800">
            <ArrowLeft size={20} /> Back to Dashboard
          </button>
          <h1 className="text-4xl font-bold">Visitor Badges Records</h1>
        </div>

        {error && <p className="text-red-600 mb-4">{error}</p>}

        <div className="mb-6">
          <input
            type="text"
            placeholder="Search visitor, host or badge ID..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full max-w-md p-4 border border-gray-300 rounded-2xl focus:border-green-600"
          />
        </div>

        <div className="bg-white rounded-3xl shadow overflow-hidden">
          <table className="w-full">
            <thead className="bg-green-700 text-white">
              <tr>
                <th className="px-6 py-4 text-left">Badge ID</th>
                <th className="px-6 py-4 text-left">Visitor Name</th>
                <th className="px-6 py-4 text-left">Host</th>
                <th className="px-6 py-4 text-left">Office</th>
                <th className="px-6 py-4 text-left">Issued</th>
                <th className="px-6 py-4 text-center">Status</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={6} className="py-20 text-center">Loading badges...</td></tr>
              ) : filteredBadges.length === 0 ? (
                <tr><td colSpan={6} className="py-20 text-center">No badges found</td></tr>
              ) : (
                filteredBadges.map(badge => (
                  <tr key={badge.id} className="border-t hover:bg-gray-50">
                    <td className="px-6 py-4 font-mono">{badge.badge_id}</td>
                    <td className="px-6 py-4">{badge.visitor_name}</td>
                    <td className="px-6 py-4">{badge.host}</td>
                    <td className="px-6 py-4">{badge.host_office}</td>
                    <td className="px-6 py-4 text-sm">{new Date(badge.issued_at).toLocaleDateString()}</td>
                    <td className="px-6 py-4 text-center">
                      <span className={`px-4 py-1 rounded-full text-xs font-bold ${badge.status === 'Active' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'}`}>
                        {badge.status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default VisitorBadges;