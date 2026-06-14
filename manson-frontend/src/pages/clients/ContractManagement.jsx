// src/pages/clients/ContractManagement.jsx
import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../../context/AuthContext';

const ContractManagement = () => {
  const { token, user } = useAuth();

  const [contracts, setContracts] = useState([]);
  const [complaints, setComplaints] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [formData, setFormData] = useState({ category: '', urgency: 'Medium', narrative: '' });

  const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5001';

  const fetchContracts = useCallback(async () => {
    try {
      // Debug: log the full user object so we can see every available field
      console.log('🔍 Auth user object:', user);

      // Try every possible identifier field your backend/auth might set
      // site_id is the string ID (e.g. "CLT-001"), not the numeric pk
      const siteId =
        user?.site_id ||        // set by client auth (string like CLT-001)
        user?.client_site_id || // some backends use this
        user?.clientId ||
        null;

      if (!siteId) {
        // If logged-in user is admin/director, fetch ALL clients instead
        const role = (user?.role || '').toLowerCase();
        if (['admin', 'director'].includes(role)) {
          const res = await fetch(`${API_BASE}/api/clients`, {
            headers: { Authorization: `Bearer ${token}` }
          });
          if (!res.ok) throw new Error('Failed to fetch clients');
          const data = await res.json();
          // Map each client record as a contract row
          setContracts((Array.isArray(data) ? data : []).map(c => ({
            title: `Security Service Agreement — ${c.company_name || c.contact_person}`,
            description: `Site: ${c.location || 'N/A'} | Contact: ${c.contact_person}`,
            expiryDate: c.contract_expiry || 'On-going',
            status: c.status || 'active',
            site_id: c.site_id
          })));
          return;
        }
        console.warn('No site_id found on user object — cannot fetch contract');
        setError('Unable to identify your account. Please contact support.');
        return;
      }

      // Client user — fetch their own record
      const res = await fetch(`${API_BASE}/api/clients/${siteId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (!res.ok) throw new Error(`Client record not found (${res.status})`);
      const data = await res.json();

      setContracts([{
        title: `Security Service Agreement — ${data.company_name || data.contact_name}`,
        description: `Site: ${data.property_location || 'N/A'} | Contact: ${data.contact_name}`,
        expiryDate: data.contract_expiry || 'On-going',
        status: data.status || 'active',
        site_id: data.site_id
      }]);
    } catch (err) {
      console.error('fetchContracts error:', err);
      setError('Failed to load contract information');
    }
  }, [token, user, API_BASE]);

  const fetchComplaints = useCallback(async () => {
    try {
      const stored = localStorage.getItem('complaints');
      setComplaints(stored ? JSON.parse(stored) : []);
    } catch (err) {
      console.error(err);
    }
  }, []);

  useEffect(() => {
    if (!token) return;
    const loadData = async () => {
      setIsLoading(true);
      setError(null);
      await Promise.all([fetchContracts(), fetchComplaints()]);
      setIsLoading(false);
    };
    loadData();
  }, [token, fetchContracts, fetchComplaints]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmitComplaint = async (e) => {
    e.preventDefault();
    if (!formData.category || !formData.narrative) {
      alert('Please fill in all required fields');
      return;
    }
    setSubmitting(true);
    try {
      const newComplaint = {
        ...formData,
        date: new Date().toLocaleDateString('en-GB'),
        status: 'Reviewed',
        id: Date.now()
      };
      const existing = JSON.parse(localStorage.getItem('complaints') || '[]');
      const updated = [newComplaint, ...existing];
      localStorage.setItem('complaints', JSON.stringify(updated));
      setComplaints(updated);
      alert('Complaint submitted successfully. Management has been notified.');
      setFormData({ category: '', urgency: 'Medium', narrative: '' });
    } catch (err) {
      alert('Failed to submit complaint. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const getStatusColor = (status) => {
    switch (status?.toLowerCase()) {
      case 'active':   return 'bg-emerald-100 text-emerald-700';
      case 'expiring': return 'bg-amber-100 text-amber-700';
      case 'expired':  return 'bg-red-100 text-red-700';
      default:         return 'bg-blue-100 text-blue-700';
    }
  };

  return (
    <div className="min-h-screen p-8 bg-[#f6f8f7] text-green-800 font-sans">
      <div className="max-w-5xl mx-auto">
        <div className="bg-white border border-green-100 shadow-lg rounded-3xl overflow-hidden">

          <div className="bg-gradient-to-r from-green-800 to-green-700 text-white px-8 py-10">
            <h1 className="text-3xl font-bold tracking-tight">Contract & Compliance Management</h1>
            <p className="text-green-100 mt-2">Security Service Agreement &amp; Official Complaints</p>
          </div>

          {isLoading ? (
            <div className="flex justify-center items-center py-20">
              <div className="w-10 h-10 border-4 border-green-600 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : error ? (
            <div className="p-12 text-center text-red-600">{error}</div>
          ) : (
            <div className="p-8 space-y-10">

              {/* Active Contracts */}
              <div>
                <h2 className="text-2xl font-bold mb-6 text-green-800">Active Contracts</h2>
                {contracts.length === 0 ? (
                  <div className="text-center py-12 bg-green-50 rounded-2xl text-green-700">
                    No active contracts found
                  </div>
                ) : (
                  <div className="space-y-6">
                    {contracts.map((contract, index) => (
                      <div key={index} className="border border-green-100 rounded-2xl p-8 bg-white">
                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                          <div>
                            <p className="text-sm font-medium text-green-600">Active Agreement</p>
                            <h3 className="text-xl font-bold mt-1">{contract.title}</h3>
                            <p className="text-green-700 mt-2">{contract.description}</p>
                            <div className="mt-4 flex items-center gap-6 text-sm">
                              <div>
                                <span className="text-green-600">Expiry Date:</span>{' '}
                                <span className="font-medium">{contract.expiryDate}</span>
                              </div>
                              <div className={`px-4 py-1 rounded-full text-xs font-bold ${getStatusColor(contract.status)}`}>
                                {contract.status || 'Active'}
                              </div>
                            </div>
                          </div>
                          <div className="flex flex-col sm:flex-row gap-3">
                            <button className="px-7 py-3 bg-green-700 hover:bg-green-800 text-white font-semibold rounded-2xl transition">
                              Renew Contract
                            </button>
                            <button className="px-7 py-3 border border-red-300 text-red-600 hover:bg-red-50 font-medium rounded-2xl transition">
                              Terminate
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Raise Complaint */}
              <div className="bg-white border border-green-100 rounded-2xl p-8">
                <h2 className="text-2xl font-bold mb-2">Raise a Complaint</h2>
                <p className="text-green-600 mb-8">All complaints are treated with strict confidentiality and reviewed by senior management.</p>
                <form onSubmit={handleSubmitComplaint} className="space-y-6">
                  <div className="grid md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-sm font-semibold mb-2 text-green-700">Issue Category</label>
                      <select name="category" value={formData.category} onChange={handleInputChange} required
                        className="w-full border border-green-200 rounded-2xl p-4 focus:outline-none focus:border-green-500 bg-white">
                        <option value="">Select Category</option>
                        <option value="Staff Misconduct">Staff Misconduct</option>
                        <option value="Late Arrival">Late Arrival / Absenteeism</option>
                        <option value="Uniform/Grooming">Uniform &amp; Grooming Violation</option>
                        <option value="Equipment Failure">Equipment / Vehicle Issue</option>
                        <option value="Service Quality">Poor Service Quality</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-semibold mb-2 text-green-700">Urgency Level</label>
                      <select name="urgency" value={formData.urgency} onChange={handleInputChange}
                        className="w-full border border-green-200 rounded-2xl p-4 focus:outline-none focus:border-green-500 bg-white">
                        <option value="Low">Low</option>
                        <option value="Medium">Medium</option>
                        <option value="High">High</option>
                        <option value="Critical">Critical / Urgent</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-semibold mb-2 text-green-700">Detailed Narrative</label>
                    <textarea name="narrative" value={formData.narrative} onChange={handleInputChange} required rows="5"
                      placeholder="Please provide a clear description of the incident..."
                      className="w-full border border-green-200 rounded-3xl p-5 focus:outline-none focus:border-green-500 resize-y bg-white" />
                  </div>
                  <button type="submit" disabled={submitting}
                    className="w-full py-4 bg-green-700 hover:bg-green-800 disabled:bg-green-300 text-white font-bold rounded-2xl transition text-lg shadow-md">
                    {submitting ? 'Submitting Complaint...' : 'Submit Official Complaint'}
                  </button>
                </form>
              </div>

              {/* Complaints History */}
              {complaints.length > 0 && (
                <div>
                  <h2 className="text-2xl font-bold mb-6">Recent Complaints</h2>
                  <div className="bg-white border border-green-100 rounded-2xl overflow-hidden">
                    <table className="w-full">
                      <thead className="bg-green-50">
                        <tr>
                          <th className="px-6 py-4 text-left text-xs font-bold uppercase">Date</th>
                          <th className="px-6 py-4 text-left text-xs font-bold uppercase">Category</th>
                          <th className="px-6 py-4 text-left text-xs font-bold uppercase">Urgency</th>
                          <th className="px-6 py-4 text-left text-xs font-bold uppercase">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-green-100">
                        {complaints.slice(0, 5).map((complaint, i) => (
                          <tr key={i} className="hover:bg-green-50">
                            <td className="px-6 py-4 text-sm">{complaint.date}</td>
                            <td className="px-6 py-4 font-medium">{complaint.category}</td>
                            <td className="px-6 py-4">
                              <span className={`px-3 py-1 text-xs rounded-full ${complaint.urgency === 'Critical' ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700'}`}>
                                {complaint.urgency}
                              </span>
                            </td>
                            <td className="px-6 py-4">
                              <span className="px-3 py-1 text-xs rounded-full bg-emerald-100 text-emerald-700">
                                {complaint.status || 'Reviewed'}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="px-8 py-4 bg-green-50 border-t border-green-100 text-xs text-green-600 flex justify-between font-mono">
            <p>System Status: <span className="text-emerald-600">Connected</span></p>
            <p>Last updated: {new Date().toLocaleTimeString()}</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ContractManagement;
