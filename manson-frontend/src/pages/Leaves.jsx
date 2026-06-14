import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Calendar, RefreshCw, LayoutDashboard, Plus, Search, Filter, AlertCircle, FileText, CheckCircle2, Clock, XCircle, Users } from 'lucide-react';
import axios from 'axios';

const api = axios.create({
  baseURL: 'http://localhost:5001/api',
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token') || localStorage.getItem('authToken');
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
  },
  (error) => Promise.reject(error)
);

const Leaves = () => {
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const navigate = useNavigate();

  const [leaves, setLeaves] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showApplyModal, setShowApplyModal] = useState(false);

  // Filter and Search States
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  // Apply Form State (Staff only)
  const [applyForm, setApplyForm] = useState({
    leave_type: 'Annual',
    start_date: '',
    end_date: '',
    reason: ''
  });

  const [submitting, setSubmitting] = useState(false);

  const isClient = user?.role?.toLowerCase() === 'client' || user?.role?.toLowerCase() === 'site_client';

  // Fetch Leave Records
  const fetchLeaves = async () => {
    try {
      setLoading(true);
      setError('');

      let endpoint = '/hr/leaves';

      if (isClient) {
        endpoint = `/client/site-leaves?site_id=${user?.site_id || user?.siteId}`;
      }

      const res = await api.get(endpoint);
      const data = Array.isArray(res.data) ? res.data : (res.data?.data || []);
      setLeaves(data);
    } catch (err) {
      console.error('Error fetching leaves:', err);
      setError(isClient 
        ? "Could not load guards on leave for your site." 
        : "Could not load leave records. Please check your backend.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isAuthenticated && user) {
      fetchLeaves();
    } else if (!authLoading) {
      setLoading(false);
    }
  }, [isAuthenticated, user, authLoading]);

  // Handle Leave Application (Staff Only)
  const handleApplySubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!applyForm.start_date || !applyForm.end_date || !applyForm.reason.trim()) {
      setError("Please fill all required fields.");
      return;
    }

    setSubmitting(true);
    try {
      await api.post('/hr/leaves', {
        leave_type: applyForm.leave_type,
        start_date: applyForm.start_date,
        end_date: applyForm.end_date,
        reason: applyForm.reason,
        staff_id: user?.staff_id || user?.id
      });

      setSuccess("Leave application submitted successfully!");
      setShowApplyModal(false);
      
      setApplyForm({
        leave_type: 'Annual',
        start_date: '',
        end_date: '',
        reason: ''
      });

      await fetchLeaves();
      setTimeout(() => setSuccess(''), 5000);
    } catch (err) {
      console.error("Submission error:", err);
      setError(err.response?.data?.message || "Failed to submit leave application.");
    } finally {
      setSubmitting(false);
    }
  };

  // Metrics
  const totalLeaves = leaves.length;
  const currentlyOnLeave = leaves.filter(item => {
    const today = new Date();
    const start = new Date(item.start_date);
    const end = new Date(item.end_date);
    return today >= start && today <= end && item.status?.toLowerCase() === 'approved';
  }).length;

  // Filtered Data
  const filteredLeaves = leaves.filter(leave => {
    const searchTerm = searchQuery.toLowerCase();
    const matchesSearch = 
      (leave.staff_name || leave.guard_name || leave.first_name || '').toLowerCase().includes(searchTerm) ||
      (leave.leave_type || '').toLowerCase().includes(searchTerm) ||
      (leave.reason || '').toLowerCase().includes(searchTerm);

    const matchesStatus = statusFilter === 'All' || 
                         leave.status?.toLowerCase() === statusFilter.toLowerCase();
    
    return matchesSearch && matchesStatus;
  });

  if (authLoading || loading) {
    return (
      <div className="min-h-screen bg-[#f6f8f7] flex items-center justify-center">
        <div className="text-center">
          <div className="mx-auto mb-4 border-4 rounded-full w-14 h-14 border-emerald-600 border-t-transparent animate-spin"></div>
          <p className="font-semibold tracking-wide text-green-800">Loading Leave Data...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return (
      <div className="min-h-screen bg-[#f6f8f7] flex items-center justify-center p-4">
        <div className="w-full max-w-md p-10 text-center bg-white border border-gray-200 shadow-xl rounded-3xl">
          <AlertCircle className="w-16 h-16 mx-auto mb-5 text-red-500" />
          <h2 className="mb-3 text-3xl font-black text-green-800">ACCESS DENIED</h2>
          <button 
            onClick={() => navigate('/staff-login')} 
            className="w-full py-4 font-bold text-white transition bg-emerald-700 hover:bg-emerald-800 rounded-2xl"
          >
            Authenticate
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f6f8f7] p-4 md:p-8 text-green-800">
      <div className="mx-auto max-w-7xl">
        
        {/* Header */}
        <div className="flex flex-col items-start justify-between gap-6 pb-6 mb-8 border-b border-gray-200/60 lg:flex-row lg:items-center">
          <div>
            <div className="flex items-center gap-3">
              <div className="p-2 bg-emerald-100 rounded-xl text-emerald-800">
                <Calendar className="w-7 h-7" />
              </div>
              <h1 className="text-3xl font-black tracking-tight md:text-4xl">
                {isClient ? "GUARDS ON LEAVE" : "LEAVE MANAGEMENT SYSTEM"}
              </h1>
            </div>
            <p className="mt-2 text-sm text-gray-600">
              {isClient ? (
                <>Site: <span className="font-semibold text-emerald-700">{user.site_name || user.siteName || 'Assigned Site'}</span></>
              ) : (
                <>Session Profile: <span className="font-semibold text-emerald-700">{user.first_name} {user.surname}</span></>
              )}
            </p>
          </div>
          
          <div className="flex flex-wrap w-full gap-3 sm:w-auto">
            {!isClient && (
              <button 
                onClick={() => setShowApplyModal(true)}
                className="flex-1 sm:flex-initial flex items-center justify-center gap-2 px-6 py-3.5 font-bold text-white transition bg-emerald-700 hover:bg-emerald-800 rounded-2xl shadow-md active:scale-95"
              >
                <Plus className="w-5 h-5" /> Apply for Absence
              </button>
            )}
            <button 
              onClick={fetchLeaves} 
              className="flex items-center justify-center gap-2 px-5 py-3.5 font-semibold bg-white border border-gray-200 text-gray-700 hover:bg-gray-50 rounded-2xl shadow-sm transition active:scale-95"
            >
              <RefreshCw className="w-4 h-4" /> Refresh
            </button>
            <button 
              onClick={() => navigate('/dashboard')} 
              className="flex items-center justify-center gap-2 px-5 py-3.5 font-semibold bg-white border border-gray-200 text-gray-700 hover:bg-gray-50 rounded-2xl shadow-sm transition active:scale-95"
            >
              <LayoutDashboard className="w-4 h-4" /> Dashboard
            </button>
          </div>
        </div>

        {/* Metrics - Different for Clients */}
        {isClient ? (
          <div className="grid grid-cols-1 gap-4 mb-8 md:grid-cols-3">
            <div className="p-6 bg-white border shadow-sm border-gray-200/60 rounded-3xl">
              <p className="text-sm font-semibold tracking-wide text-gray-500 uppercase">Total on Leave</p>
              <p className="mt-4 text-4xl font-black text-green-800">{totalLeaves}</p>
            </div>
            <div className="p-6 bg-white border shadow-sm border-gray-200/60 rounded-3xl">
              <p className="text-sm font-semibold tracking-wide uppercase text-amber-600">Currently Absent</p>
              <p className="mt-4 text-4xl font-black text-amber-600">{currentlyOnLeave}</p>
            </div>
            <div className="p-6 bg-white border shadow-sm border-gray-200/60 rounded-3xl">
              <p className="text-sm font-semibold tracking-wide text-blue-600 uppercase">Upcoming</p>
              <p className="mt-4 text-4xl font-black text-blue-600">
                {leaves.filter(l => new Date(l.start_date) > new Date()).length}
              </p>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4 mb-8 lg:grid-cols-4">
            <div className="p-6 bg-white border shadow-sm border-gray-200/60 rounded-3xl">
              <p className="text-sm font-semibold tracking-wide text-gray-400 uppercase">Total Records</p>
              <p className="mt-4 text-4xl font-black text-green-800">{totalLeaves}</p>
            </div>
            <div className="p-6 bg-white border shadow-sm border-gray-200/60 rounded-3xl">
              <p className="text-sm font-semibold tracking-wide uppercase text-amber-600">Pending</p>
              <p className="mt-4 text-4xl font-black text-amber-600">
                {leaves.filter(item => item.status?.toLowerCase() === 'pending').length}
              </p>
            </div>
            <div className="p-6 bg-white border shadow-sm border-gray-200/60 rounded-3xl">
              <p className="text-sm font-semibold tracking-wide uppercase text-emerald-600">Approved</p>
              <p className="mt-4 text-4xl font-black text-emerald-600">
                {leaves.filter(item => item.status?.toLowerCase() === 'approved').length}
              </p>
            </div>
            <div className="p-6 bg-white border shadow-sm border-gray-200/60 rounded-3xl">
              <p className="text-sm font-semibold tracking-wide text-red-600 uppercase">Rejected</p>
              <p className="mt-4 text-4xl font-black text-red-600">
                {leaves.filter(item => item.status?.toLowerCase() === 'rejected').length}
              </p>
            </div>
          </div>
        )}

        {/* Messages */}
        {error && (
          <div className="flex items-center gap-3 p-4 mb-6 text-red-800 border border-red-200 bg-red-50 rounded-2xl">
            <AlertCircle className="w-5 h-5" />
            <span>{error}</span>
          </div>
        )}
        {success && (
          <div className="flex items-center gap-3 p-4 mb-6 border border-emerald-200 bg-emerald-50 text-emerald-900 rounded-2xl">
            <CheckCircle2 className="w-5 h-5" />
            <span>{success}</span>
          </div>
        )}

        {/* Filters */}
        <div className="p-6 mb-8 bg-white border shadow-sm border-gray-200/60 rounded-3xl">
          <div className="flex items-center gap-2 mb-4">
            <Filter className="w-4 h-4 text-emerald-600" />
            <h3 className="text-xs font-bold tracking-wider text-green-800 uppercase">Filters</h3>
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="relative md:col-span-2">
              <div className="relative">
                <Search className="absolute w-4 h-4 text-gray-400 -translate-y-1/2 left-4 top-1/2" />
                <input 
                  type="text" 
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={isClient ? "Search by guard name..." : "Search leave type or reason..."}
                  className="w-full py-3 pr-4 text-sm border border-gray-200 outline-none pl-11 focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600 rounded-2xl bg-gray-50/50"
                />
              </div>
            </div>
            <div>
              <select 
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full px-4 py-3 text-sm border border-gray-200 outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600 bg-gray-50/50 rounded-2xl"
              >
                <option value="All">All Status</option>
                <option value="Pending">Pending</option>
                <option value="Approved">Approved</option>
                <option value="Rejected">Rejected</option>
              </select>
            </div>
          </div>
        </div>

        {/* Main Table */}
        <div className="overflow-hidden bg-white border shadow-sm border-gray-200/60 rounded-3xl">
          <div className="p-6 border-b border-gray-100 bg-gray-50/30">
            <h2 className="text-xl font-bold tracking-tight text-green-800">
              {isClient ? "Guards on Leave - Your Site" : "Leave Records"} ({filteredLeaves.length})
            </h2>
          </div>

          {filteredLeaves.length === 0 ? (
            <div className="py-24 text-center">
              <Users className="w-16 h-16 mx-auto mb-4 text-gray-300" />
              <p className="text-lg font-medium text-gray-400">
                {isClient ? "No guards are currently on leave for your site." : "No leave records found."}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="text-xs font-bold tracking-wider text-gray-400 uppercase border-b border-gray-100 bg-gray-50/70">
                    {isClient && <th className="p-5">Guard Name</th>}
                    <th className="p-5">Leave Type</th>
                    <th className="p-5">Start Date</th>
                    <th className="p-5">End Date</th>
                    <th className="p-5">Duration</th>
                    <th className="p-5">Status</th>
                    {!isClient && <th className="p-5">Reason</th>}
                  </tr>
                </thead>
                <tbody className="text-sm font-medium divide-y divide-gray-100">
                  {filteredLeaves.map((leave, index) => {
                    const startDate = new Date(leave.start_date);
                    const endDate = new Date(leave.end_date);
                    const duration = Math.ceil((endDate - startDate) / (1000 * 60 * 60 * 24)) + 1;

                    return (
                      <tr key={leave.id || index} className="transition-colors hover:bg-gray-50/50">
                        {isClient && (
                          <td className="p-5 font-semibold text-green-800">
                            {leave.staff_name || leave.guard_name || leave.first_name + ' ' + (leave.surname || '')}
                          </td>
                        )}
                        <td className="p-5">{leave.leave_type}</td>
                        <td className="p-5 text-gray-600">{startDate.toLocaleDateString()}</td>
                        <td className="p-5 text-gray-600">{endDate.toLocaleDateString()}</td>
                        <td className="p-5 font-mono">{duration} day{duration > 1 ? 's' : ''}</td>
                        <td className="p-5">
                          <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase ${
                            leave.status?.toLowerCase() === 'approved' ? 'bg-emerald-100 text-emerald-800' :
                            leave.status?.toLowerCase() === 'rejected' ? 'bg-red-100 text-red-800' : 'bg-amber-100 text-amber-800'
                          }`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${
                              leave.status?.toLowerCase() === 'approved' ? 'bg-emerald-500' :
                              leave.status?.toLowerCase() === 'rejected' ? 'bg-red-500' : 'bg-amber-500'
                            }`} />
                            {leave.status || 'Pending'}
                          </span>
                        </td>
                        {!isClient && (
                          <td className="max-w-xs p-5 text-gray-500 truncate" title={leave.reason}>
                            {leave.reason}
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Apply Modal - Only shown to non-clients */}
      {showApplyModal && !isClient && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-lg overflow-hidden bg-white shadow-2xl rounded-3xl">
            <div className="p-8">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-black text-green-800">Apply for Absence</h2>
                <button 
                  onClick={() => setShowApplyModal(false)}
                  className="flex items-center justify-center w-8 h-8 text-xl bg-gray-100 rounded-full hover:bg-gray-200"
                >
                  ×
                </button>
              </div>

              <form onSubmit={handleApplySubmit} className="space-y-5">
                <div>
                  <label className="block mb-1.5 text-xs font-bold uppercase text-gray-500">Leave Type</label>
                  <select
                    value={applyForm.leave_type}
                    onChange={(e) => setApplyForm({ ...applyForm, leave_type: e.target.value })}
                    className="w-full px-4 py-3.5 border border-gray-200 rounded-2xl focus:border-emerald-600"
                  >
                    <option value="Annual">Annual Leave</option>
                    <option value="Sick">Sick Leave</option>
                    <option value="Maternity">Maternity Leave</option>
                    <option value="Paternity">Paternity Leave</option>
                    <option value="Unpaid">Unpaid Leave</option>
                    <option value="Compassionate">Compassionate Leave</option>
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block mb-1.5 text-xs font-bold uppercase text-gray-500">Start Date</label>
                    <input
                      type="date"
                      value={applyForm.start_date}
                      onChange={(e) => setApplyForm({ ...applyForm, start_date: e.target.value })}
                      className="w-full px-4 py-3.5 border border-gray-200 rounded-2xl focus:border-emerald-600"
                      required
                    />
                  </div>
                  <div>
                    <label className="block mb-1.5 text-xs font-bold uppercase text-gray-500">End Date</label>
                    <input
                      type="date"
                      value={applyForm.end_date}
                      onChange={(e) => setApplyForm({ ...applyForm, end_date: e.target.value })}
                      className="w-full px-4 py-3.5 border border-gray-200 rounded-2xl focus:border-emerald-600"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block mb-1.5 text-xs font-bold uppercase text-gray-500">Reason</label>
                  <textarea
                    value={applyForm.reason}
                    onChange={(e) => setApplyForm({ ...applyForm, reason: e.target.value })}
                    className="w-full px-4 py-3.5 border border-gray-200 rounded-2xl focus:border-emerald-600 h-28 resize-none"
                    placeholder="Provide details about your leave request..."
                    required
                  />
                </div>

                <div className="flex gap-3 pt-4">
                  <button
                    type="button"
                    onClick={() => setShowApplyModal(false)}
                    className="flex-1 py-4 font-bold text-gray-600 border border-gray-200 rounded-2xl hover:bg-gray-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="flex-1 py-4 font-bold text-white bg-emerald-700 hover:bg-emerald-800 rounded-2xl disabled:opacity-50"
                  >
                    {submitting ? 'Submitting...' : 'Submit Application'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Leaves;