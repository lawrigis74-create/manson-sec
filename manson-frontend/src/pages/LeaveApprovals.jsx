import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ShieldAlert, RefreshCw, CheckCircle, XCircle, Search, Filter, CalendarDays, FileSpreadsheet, User, Clock } from 'lucide-react';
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

const LeaveApprovals = () => {
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const navigate = useNavigate();

  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [processingId, setProcessingId] = useState(null);

  // Administrative Layout Filter Engines
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  const fetchGlobalLeaves = async () => {
    try {
      setLoading(true);
      setError('');
      const res = await api.get('/hr/admin/leaves');
      setApplications(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error('Admin leave fetch system error:', err);
      setError(err.response?.data?.message || 'Access failure: Could not reach target index database metrics endpoints.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const role = user?.role?.toLowerCase();
    if (isAuthenticated && (role === 'admin' || role === 'director' || role === 'hr')) {
      fetchGlobalLeaves();
    } else if (!authLoading) {
      setLoading(false);
    }
  }, [isAuthenticated, user, authLoading]);

  // Handle Status Decisions (Approve / Reject Actions)
  const handleStatusUpdate = async (id, decisionTarget) => {
    setProcessingId(id);
    setError('');
    setSuccess('');
    try {
      await api.patch(`/hr/admin/leaves/${id}/status`, { status: decisionTarget });
      setSuccess(`Application file index ref #${id} marked as ${decisionTarget} safely.`);
      
      // Local state modification to dodge full grid rebuild flashes
      setApplications(prev => prev.map(item => item.id === id ? { ...item, status: decisionTarget } : item));
      setTimeout(() => setSuccess(''), 4000);
    } catch (err) {
      setError(err.response?.data?.message || 'Transaction state update aborted due to a server connection failure.');
    } finally {
      setProcessingId(null);
    }
  };

  // High-Level Summary Metrics calculations
  const totalCount = applications.length;
  const activePending = applications.filter(a => a.status?.toLowerCase() === 'pending').length;
  const activeApproved = applications.filter(a => a.status?.toLowerCase() === 'approved').length;

  // Search Matrix Pipeline Logic
  const filteredRecords = applications.filter(item => {
    const matchesSearch = (item.staff_id || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
                          (item.leave_type || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
                          (item.reason || '').toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === 'All' || item.status?.toLowerCase() === statusFilter.toLowerCase();
    return matchesSearch && matchesStatus;
  });

  // Guard Rails Evaluation Component Check
  const currentUserRole = user?.role?.toLowerCase();
  const hasAccessClearance = currentUserRole === 'admin' || currentUserRole === 'director' || currentUserRole === 'hr';

  if (authLoading || loading) {
    return (
      <div className="min-h-screen bg-[#f6f8f7] flex items-center justify-center">
        <div className="text-center">
          <div className="w-14 h-14 mx-auto mb-4 border-4 border-emerald-600 rounded-full border-t-transparent animate-spin"></div>
          <p className="font-semibold text-green-800 tracking-wide">Compiling Central Management Matrix Schema...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated || !hasAccessClearance) {
    return (
      <div className="min-h-screen bg-[#f6f8f7] flex items-center justify-center p-4">
        <div className="w-full max-w-md p-10 text-center bg-white border border-gray-200 shadow-xl rounded-3xl">
          <ShieldAlert className="w-16 h-16 mx-auto mb-5 text-red-500" />
          <h2 className="mb-3 text-3xl font-black text-green-800">ELEVATED PRIVILEGES REQUIRED</h2>
          <p className="mb-8 text-gray-500">Your profile context role lacks matching authentication credentials.</p>
          <button onClick={() => navigate('/dashboard')} className="w-full py-4 font-bold text-white transition bg-emerald-700 hover:bg-emerald-800 rounded-2xl shadow-md">
            Return to Dashboard Node
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f6f8f7] p-4 md:p-8 text-green-800">
      <div className="mx-auto max-w-7xl">
        
        {/* Module Banner Top Row */}
        <div className="flex flex-col gap-6 justify-between items-start pb-6 mb-8 border-b border-gray-200/60 lg:flex-row lg:items-center">
          <div>
            <div className="flex items-center gap-3">
              <div className="p-2 bg-emerald-800 rounded-xl text-white">
                <FileSpreadsheet className="w-7 h-7" />
              </div>
              <h1 className="text-3xl font-black tracking-tight text-green-800 md:text-4xl">GLOBAL ABSENCE OVERVIEW</h1>
            </div>
            <p className="mt-2 text-sm text-gray-600">
              System Console Profile: <span className="font-bold text-emerald-700 uppercase">{user.first_name} ({user.role})</span> • Active Administrative File Pipeline.
            </p>
          </div>
          
          <div className="flex gap-3 w-full sm:w-auto">
            <button onClick={fetchGlobalLeaves} className="flex-1 sm:flex-initial flex items-center justify-center gap-2 px-5 py-3.5 font-semibold bg-white border border-gray-200 text-gray-700 hover:bg-gray-50 rounded-2xl shadow-sm transition active:scale-95">
              <RefreshCw className="w-4 h-4" /> Refresh Global Pool
            </button>
            <button onClick={() => navigate('/dashboard')} className="flex-1 sm:flex-initial flex items-center justify-center gap-2 px-5 py-3.5 font-semibold bg-white border border-gray-200 text-gray-700 hover:bg-gray-50 rounded-2xl shadow-sm transition active:scale-95">
              Return to Dashboard
            </button>
          </div>
        </div>

        {/* Executive Quick Stats Cards Grid */}
        <div className="grid grid-cols-1 gap-4 mb-8 sm:grid-cols-3">
          <div className="p-6 bg-white border border-gray-200/60 shadow-sm rounded-3xl">
            <p className="text-xs font-bold tracking-wider text-gray-400 uppercase">Aggregated Submissions</p>
            <p className="mt-2 text-4xl font-black text-green-800">{totalCount}</p>
          </div>
          <div className="p-6 bg-white border border-gray-200/60 shadow-sm rounded-3xl">
            <p className="text-xs font-bold tracking-wider text-amber-600 uppercase">Awaiting Action</p>
            <p className="mt-2 text-4xl font-black text-amber-600">{activePending}</p>
          </div>
          <div className="p-6 bg-white border border-gray-200/60 shadow-sm rounded-3xl">
            <p className="text-xs font-bold tracking-wider text-emerald-600 uppercase">Authorized Clearances</p>
            <p className="mt-2 text-4xl font-black text-emerald-600">{activeApproved}</p>
          </div>
        </div>

        {/* Messaging Feedback Slots */}
        {error && (
          <div className="p-4 mb-6 border border-red-200 bg-red-50 text-red-800 rounded-2xl flex items-center gap-3 font-medium shadow-sm">
            <XCircle className="w-5 h-5 text-red-600 shrink-0" />
            <span>{error}</span>
          </div>
        )}
        {success && (
          <div className="p-4 mb-6 border border-emerald-200 bg-emerald-50 text-emerald-900 rounded-2xl flex items-center gap-3 font-semibold shadow-sm">
            <CheckCircle className="w-5 h-5 text-emerald-600 shrink-0" />
            <span>{success}</span>
          </div>
        )}

        {/* Global Evaluation Filters Box */}
        <div className="p-6 mb-8 bg-white border border-gray-200/60 shadow-sm rounded-3xl">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="md:col-span-2 relative">
              <label className="block mb-1.5 text-xs font-bold text-gray-400 uppercase tracking-wide">Cross-Reference Search Query Engine</label>
              <div className="relative">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input 
                  type="text" 
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Query parameters by matching Staff ID, leave reason context, category types..."
                  className="w-full pl-11 pr-4 py-3.5 border border-gray-200 focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600 outline-none rounded-2xl bg-gray-50/40 text-sm font-medium text-green-800 transition"
                />
              </div>
            </div>
            <div>
              <label className="block mb-1.5 text-xs font-bold text-gray-400 uppercase tracking-wide">System Status Core Partition</label>
              <select 
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full px-4 py-3.5 border border-gray-200 focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600 outline-none bg-gray-50/40 rounded-2xl text-sm font-semibold text-green-800 transition"
              >
                <option value="All">All System Folders</option>
                <option value="Pending">Pending Evaluation Matrix</option>
                <option value="Approved">Approved / Cleared Documents</option>
                <option value="Rejected">Rejected / Denied Indexes</option>
              </select>
            </div>
          </div>
        </div>

        {/* Consolidated Roster Registry Table */}
        <div className="bg-white border border-gray-200/60 shadow-sm rounded-3xl overflow-hidden">
          <div className="p-6 border-b border-gray-100 flex items-center justify-between bg-gray-50/20">
            <h2 className="text-xl font-bold tracking-tight text-green-800">Master Roster Inquiries Pool ({filteredRecords.length})</h2>
          </div>
          
          {filteredRecords.length === 0 ? (
            <div className="py-24 text-center">
              <CalendarDays className="w-16 h-16 mx-auto mb-4 text-gray-300 stroke-[1.3]" />
              <p className="text-lg font-medium text-gray-400">No matching roster data records currently index mapped inside selected scope criteria.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-gray-50/60 text-xs font-bold uppercase tracking-wider text-gray-400 border-b border-gray-100">
                    <th className="p-5">Applicant Reference ID</th>
                    <th className="p-5">Leave Category</th>
                    <th className="p-5">Inclusive Range Dates</th>
                    <th className="p-5">Justification Proof Notes</th>
                    <th className="p-5">Workflow Audit Condition</th>
                    <th className="p-5 text-center">Execution Controls</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 text-sm font-medium">
                  {filteredRecords.map((item) => {
                    const statusVal = (item.status || 'pending').toLowerCase();
                    const isRowProcessing = processingId === item.id;
                    
                    return (
                      <tr key={item.id} className="hover:bg-gray-50/40 transition-colors">
                        <td className="p-5 font-bold text-emerald-800 whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            <User className="w-4 h-4 text-gray-400" />
                            <span>{item.staff_id}</span>
                          </div>
                        </td>
                        <td className="p-5">
                          <span className="px-2.5 py-1 bg-gray-100 text-gray-800 rounded-lg text-xs font-bold uppercase tracking-wide">
                            {item.leave_type}
                          </span>
                        </td>
                        <td className="p-5 text-gray-600 font-mono text-xs whitespace-nowrap">
                          {item.start_date ? new Date(item.start_date).toLocaleDateString() : 'N/A'} — {item.end_date ? new Date(item.end_date).toLocaleDateString() : 'N/A'}
                        </td>
                        <td className="p-5 text-gray-500 max-w-xs truncate" title={item.reason}>
                          {item.reason}
                        </td>
                        <td className="p-5">
                          <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider ${
                            statusVal === 'approved' ? 'bg-emerald-100 text-emerald-800' :
                            statusVal === 'rejected' ? 'bg-red-100 text-red-800' : 'bg-amber-100 text-amber-800'
                          }`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${statusVal === 'approved' ? 'bg-emerald-500' : statusVal === 'rejected' ? 'bg-red-500' : 'bg-amber-500'}`} />
                            {item.status || 'Pending'}
                          </span>
                        </td>
                        <td className="p-5 whitespace-nowrap">
                          {statusVal === 'pending' ? (
                            <div className="flex items-center justify-center gap-2">
                              <button
                                disabled={isRowProcessing}
                                onClick={() => handleStatusUpdate(item.id, 'Approved')}
                                className="p-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded-xl transition font-semibold flex items-center gap-1 text-xs border border-emerald-200/50"
                              >
                                <CheckCircle className="w-4 h-4" /> Clear File
                              </button>
                              <button
                                disabled={isRowProcessing}
                                onClick={() => handleStatusUpdate(item.id, 'Rejected')}
                                className="p-2 bg-red-50 hover:bg-red-100 text-red-700 rounded-xl transition font-semibold flex items-center gap-1 text-xs border border-red-200/50"
                              >
                                <XCircle className="w-4 h-4" /> Reject
                              </button>
                            </div>
                          ) : (
                            <div className="text-center text-xs font-semibold text-gray-400 italic flex items-center justify-center gap-1">
                              <Clock className="w-3.5 h-3.5" /> Handled Archival
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default LeaveApprovals;