import React, { useState, useEffect } from 'react';

const GuardApplicationsView = () => {
  const [applications, setApplications] = useState([]);
  const [filteredApps, setFilteredApps] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  // Action states
  const [updatingId, setUpdatingId] = useState(null);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [rejectingId, setRejectingId] = useState(null);
  const [rejectionReason, setRejectionReason] = useState('');

  // Filters
  const [statusFilter, setStatusFilter] = useState('All');
  const [startDate, setStartDate] = useState('2026-01-01');
  const [endDate, setEndDate] = useState('2026-12-31');

  useEffect(() => {
    fetchApplications();
  }, []);

  useEffect(() => {
    applyFilters();
  }, [applications, statusFilter, startDate, endDate]);

  const fetchApplications = async () => {
    try {
      setLoading(true);
      setError('');
      const token = localStorage.getItem('token');

      const response = await fetch('http://localhost:5001/api/guards/applications', {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      const result = await response.json();

      if (result.success) {
        setApplications(result.applications || []);
        console.log(`✅ Loaded ${result.applications?.length || 0} applications`);
      } else {
        setError(result.error || 'Failed to load applications');
      }
    } catch (err) {
      setError('Cannot connect to server.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const applyFilters = () => {
    let filtered = [...applications];

    if (statusFilter !== 'All') {
      filtered = filtered.filter(app => 
        app.status?.toLowerCase() === statusFilter.toLowerCase()
      );
    }

    filtered = filtered.filter(app => {
      if (!app.commencement_date) return false;
      try {
        const date = new Date(app.commencement_date);
        if (isNaN(date.getTime())) return false;
        const appDateStr = date.toISOString().split('T')[0];
        return appDateStr >= startDate && appDateStr <= endDate;
      } catch {
        return false;
      }
    });

    setFilteredApps(filtered);
  };

  const updateStatus = async (id, newStatus, reason = null) => {
    setUpdatingId(id);
    try {
      const token = localStorage.getItem('token');

      const response = await fetch(`http://localhost:5001/api/guards/applications/${id}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          status: newStatus,
          reviewerRole: 'Director',
          rejectionReason: reason
        })
      });

      const result = await response.json();

      if (result.success) {
        setApplications(prev =>
          prev.map(app =>
            app.id === id ? { ...app, status: newStatus, rejection_reason: reason } : app
          )
        );
        setSuccessMessage(`Application ${newStatus.toLowerCase()} successfully!`);
        setTimeout(() => setSuccessMessage(''), 5000);
      } else {
        setError(result.error || 'Failed to update status');
      }
    } catch (err) {
      setError('Failed to update status. Please try again.');
      console.error(err);
    } finally {
      setUpdatingId(null);
    }
  };

  const clearFilters = () => {
    setStatusFilter('All');
    setStartDate('2026-01-01');
    setEndDate('2026-12-31');
  };

  const getStatusColor = (status) => {
    switch (status?.toLowerCase()) {
      case 'approved': return 'bg-green-100 text-green-700 border border-green-200';
      case 'rejected': return 'bg-red-100 text-red-700 border border-red-200';
      case 'pending': return 'bg-yellow-100 text-yellow-700 border border-yellow-200';
      default: return 'bg-gray-100 text-gray-600';
    }
  };

  if (loading) {
    return <div className="min-h-screen bg-[#f6f8f7] flex items-center justify-center text-xl">Loading applications...</div>;
  }

  return (
    <div className="min-h-screen bg-[#f6f8f7] text-green-800 p-6 md:p-10">
      <div className="max-w-7xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-4xl font-bold text-green-800">Guard Deployment Applications</h1>
            <p className="text-green-600 mt-1">Review and manage client requests</p>
          </div>
          <button
            onClick={fetchApplications}
            className="bg-green-700 hover:bg-green-800 text-white px-6 py-3 rounded-2xl flex items-center gap-2"
          >
            ↻ Refresh Data
          </button>
        </div>

        {/* Filters */}
        <div className="bg-white p-6 rounded-3xl shadow mb-8">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-lg font-semibold text-green-800">Filters</h2>
            <button onClick={clearFilters} className="text-green-700 hover:underline text-sm">
              Clear All Filters
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <div>
              <label className="block text-sm font-medium text-green-700 mb-2">Status</label>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full p-3 border border-green-200 rounded-2xl focus:outline-none focus:border-green-500"
              >
                <option value="All">All Applications</option>
                <option value="Pending">Pending</option>
                <option value="Approved">Approved</option>
                <option value="Rejected">Rejected</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-green-700 mb-2">From Date</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full p-3 border border-green-200 rounded-2xl focus:outline-none focus:border-green-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-green-700 mb-2">To Date</label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full p-3 border border-green-200 rounded-2xl focus:outline-none focus:border-green-500"
              />
            </div>

            <div className="flex items-end">
              <div className="bg-green-50 text-green-700 px-4 py-3 rounded-2xl w-full text-sm font-medium">
                Showing <strong>{filteredApps.length}</strong> of <strong>{applications.length}</strong> applications
              </div>
            </div>
          </div>
        </div>

        {successMessage && (
          <div className="mb-6 p-4 bg-green-100 text-green-700 rounded-2xl text-center font-medium">
            {successMessage}
          </div>
        )}
        {error && (
          <div className="mb-6 p-4 bg-red-100 text-red-700 rounded-2xl text-center">
            {error}
          </div>
        )}

        {/* Table */}
        <div className="bg-white rounded-3xl shadow-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1100px]">
              <thead>
                <tr className="bg-green-700 text-white">
                  <th className="px-6 py-5 text-left">Applicant</th>
                  <th className="px-6 py-5 text-left">ID Number</th>
                  <th className="px-6 py-5 text-left">Contact</th>
                  <th className="px-6 py-5 text-left">Service Request</th>
                  <th className="px-6 py-5 text-left">Location</th>
                  <th className="px-6 py-5 text-left">Start Date</th>
                  <th className="px-6 py-5 text-left">Status</th>
                  <th className="px-6 py-5 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-green-100">
                {filteredApps.map((app) => (
                  <tr key={app.id} className="hover:bg-green-50 transition-colors">
                    <td className="px-6 py-6 font-semibold">{app.first_name} {app.last_name}</td>
                    <td className="px-6 py-6 font-mono">{app.id_number}</td>
                    <td className="px-6 py-6">
                      <div>{app.email}</div>
                      <div className="text-sm text-green-600">{app.phone_number}</div>
                    </td>
                    <td className="px-6 py-6">
                      <div>{app.assigned_shift} Shift • {app.guard_quantity} Guard(s)</div>
                      <div className="font-bold text-green-600">KSh {parseFloat(app.total_amount || 0).toLocaleString()}</div>
                    </td>
                    <td className="px-6 py-6">{app.location_area} ({app.location_type})</td>
                    <td className="px-6 py-6">
                      {app.commencement_date ? new Date(app.commencement_date).toLocaleDateString('en-GB') : 'N/A'}
                    </td>
                    <td className="px-6 py-6">
                      <span className={`px-4 py-2 rounded-2xl text-sm font-semibold ${getStatusColor(app.status)}`}>
                        {app.status}
                      </span>
                    </td>
                    <td className="px-6 py-6 text-center">
                      {app.status === 'Pending' && (
                        <div className="flex gap-3 justify-center">
                          <button
                            onClick={() => updateStatus(app.id, 'Approved')}
                            disabled={updatingId === app.id}
                            className="bg-green-700 hover:bg-green-800 disabled:bg-green-400 text-white px-6 py-2.5 rounded-2xl text-sm font-medium transition-all"
                          >
                            Approve
                          </button>
                          <button
                            onClick={() => {
                              setRejectingId(app.id);
                              setShowRejectModal(true);
                              setRejectionReason('');
                            }}
                            className="bg-red-600 hover:bg-red-700 text-white px-6 py-2.5 rounded-2xl text-sm font-medium transition-all"
                          >
                            Reject
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {filteredApps.length === 0 && (
            <div className="text-center py-20 text-green-600">
              No applications match your selected filters.
            </div>
          )}
        </div>
      </div>

      {/* Rejection Modal */}
      {showRejectModal && (
        <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-50">
          <div className="bg-white rounded-3xl p-8 w-full max-w-md mx-4">
            <h2 className="text-2xl font-bold text-red-700 mb-4">Reject Application</h2>
            <textarea
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              placeholder="Please provide a reason for rejection..."
              className="w-full h-32 p-4 border border-red-200 rounded-2xl focus:outline-none focus:border-red-500 resize-y"
            />
            <div className="flex gap-4 mt-6">
              <button
                onClick={() => {
                  setShowRejectModal(false);
                  setRejectionReason('');
                }}
                className="flex-1 py-3 border border-gray-300 rounded-2xl font-medium hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  if (rejectionReason.trim()) {
                    updateStatus(rejectingId, 'Rejected', rejectionReason);
                    setShowRejectModal(false);
                    setRejectionReason('');
                  }
                }}
                disabled={!rejectionReason.trim()}
                className="flex-1 py-3 bg-red-600 text-white rounded-2xl font-semibold disabled:bg-gray-400"
              >
                Confirm Rejection
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default GuardApplicationsView;