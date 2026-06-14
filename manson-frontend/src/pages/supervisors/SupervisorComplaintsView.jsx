import React, { useState, useEffect } from 'react';

const SupervisorComplaintsView = () => {
  const [complaints, setComplaints] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [urgencyFilter, setUrgencyFilter] = useState('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [expandedRow, setExpandedRow] = useState(null);
  const [submittingFeedbackId, setSubmittingFeedbackId] = useState(null);

  useEffect(() => {
    fetchComplaints();
  }, []);

  const fetchComplaints = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token'); 
      const response = await fetch('/api/complaints/supervisor', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      const result = await response.json();
      
      if (result.success) {
        setComplaints(result.data);
      } else {
        throw new Error(result.message || 'Failed to pull complaints log.');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleFeedbackSubmit = async (e, complaintId) => {
    e.preventDefault();
    const form = e.target;
    const feedbackText = form.feedback.value.trim();
    const nextStatus = form.status.value;

    try {
      setSubmittingFeedbackId(complaintId);
      const token = localStorage.getItem('token');
      const response = await fetch(`/api/complaints/${complaintId}/review`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ 
          status: nextStatus, 
          feedback: feedbackText 
        })
      });
      
      const result = await response.json();
      
      if (result.success) {
        setComplaints(prev => prev.map(item => 
          item.id === complaintId 
            ? { ...item, status: nextStatus, supervisor_feedback: feedbackText, reviewed_at: new Date().toISOString() } 
            : item
        ));
        setExpandedRow(null); 
      } else {
        alert(result.message || 'Failed to sync feedback properties.');
      }
    } catch (err) {
      alert('Network transmission breakdown processing feedback update.');
    } finally {
      setSubmittingFeedbackId(null);
    }
  };

  const resetFilters = () => {
    setSearchTerm('');
    setStatusFilter('all');
    setUrgencyFilter('all');
    setStartDate('');
    setEndDate('');
  };

  // Quick stat counters (calculated over raw un-filtered data for operational reference)
  const totalCount = complaints.length;
  const pendingCount = complaints.filter(c => c.status === 'pending').length;
  const criticalCount = complaints.filter(c => c.urgency === 'Critical' || c.urgency === 'High').length;

  // Multi-layered Advanced Filtering Logic
  const filteredComplaints = complaints.filter(item => {
    // 1. Text Search Input matches
    const matchesSearch = 
      (item.narrative && item.narrative.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (item.category && item.category.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (String(item.submitted_by).includes(searchTerm));
      
    // 2. Dropdown Status matches
    const matchesStatus = statusFilter === 'all' || item.status === statusFilter;
    
    // 3. Dropdown Urgency matches
    const matchesUrgency = urgencyFilter === 'all' || item.urgency === urgencyFilter;

    // 4. Incident Log Timeline Window matches
    let matchesTimeline = true;
    
    if (startDate || endDate) {
      if (item.created_at) {
        // Parse the record date normalized to local midnight for standard date comparisons
        const recordDate = new Date(item.created_at).setHours(0, 0, 0, 0);
        
        if (startDate) {
          const startTarget = new Date(startDate).setHours(0, 0, 0, 0);
          if (recordDate < startTarget) matchesTimeline = false;
        }
        
        if (endDate) {
          const endTarget = new Date(endDate).setHours(23, 59, 59, 999);
          if (recordDate > endTarget) matchesTimeline = false;
        }
      } else {
        // Fallback rule for timeline filters missing standard operational date tracking timestamps
        matchesTimeline = false; 
      }
    }
    
    return matchesSearch && matchesStatus && matchesUrgency && matchesTimeline;
  });

  const toggleRow = (id) => {
    setExpandedRow(expandedRow === id ? null : id);
  };

  // Explicit string generation for dynamic date locking constraint evaluation
  const todayString = new Date().toISOString().split('T')[0];

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f6f8f7] flex items-center justify-center font-sans text-green-800">
        <div className="text-xl font-medium animate-pulse">Loading Incident Records...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f6f8f7] py-8 px-4 sm:px-6 lg:px-8 font-sans antialiased text-gray-900">
      <div className="max-w-7xl mx-auto">
        
        {/* Header Section */}
        <div className="mb-8 border-b-2 border-gray-200 pb-5">
          <h1 className="text-3xl font-bold text-green-800 m-0">Supervisor Command Center</h1>
          <p className="text-gray-600 mt-1">Manson Security Incident Management Log & Triage Platform</p>
        </div>

        {/* Analytics Stat Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 mb-8">
          <div className="bg-white p-5 rounded-xl shadow-sm border-l-4 border-green-600">
            <div className="text-sm font-semibold text-gray-500 uppercase tracking-wider">Total Filed Logs</div>
            <div className="text-3xl font-bold text-gray-800 mt-1">{totalCount}</div>
          </div>
          <div className="bg-white p-5 rounded-xl shadow-sm border-l-4 border-amber-500">
            <div className="text-sm font-semibold text-gray-500 uppercase tracking-wider">Awaiting Review (Pending)</div>
            <div className="text-3xl font-bold text-amber-600 mt-1">{pendingCount}</div>
          </div>
          <div className="bg-white p-5 rounded-xl shadow-sm border-l-4 border-red-600">
            <div className="text-sm font-semibold text-gray-500 uppercase tracking-wider">High Priority Hazards</div>
            <div className="text-3xl font-bold text-red-600 mt-1">{criticalCount}</div>
          </div>
        </div>

        {error && (
          <div className="bg-red-50 text-red-800 p-4 rounded-xl border border-red-200 mb-6">
            <strong>Operational Sync Error:</strong> {error}
          </div>
        )}

        {/* Expanded Advanced Filter Toolbar Panel */}
        <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-200 mb-6 space-y-4">
          <div className="flex flex-col lg:flex-row gap-4 justify-between items-start lg:items-center">
            <div className="w-full lg:max-w-md">
              <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1.5">Global Text Search</label>
              <input 
                type="text"
                placeholder="Search by keyword, category, or submitter ID..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full p-2.5 border border-gray-300 rounded-lg outline-none focus:border-green-600 text-sm"
              />
            </div>

            <div className="flex flex-wrap gap-4 w-full lg:w-auto items-center">
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1.5">Incident Status</label>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="min-w-[150px] p-2.5 border border-gray-300 rounded-lg bg-white text-sm outline-none focus:border-green-600"
                >
                  <option value="all">All Records</option>
                  <option value="pending">Pending Action</option>
                  <option value="investigating">Under Investigation</option>
                  <option value="resolved">Resolved / Closed</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1.5">Urgency Matrix</label>
                <select
                  value={urgencyFilter}
                  onChange={(e) => setUrgencyFilter(e.target.value)}
                  className="min-w-[150px] p-2.5 border border-gray-300 rounded-lg bg-white text-sm outline-none focus:border-green-600"
                >
                  <option value="all">All Priorities</option>
                  <option value="Low">Low Priority</option>
                  <option value="Medium">Medium Priority</option>
                  <option value="High">High Priority</option>
                  <option value="Critical">Critical Priority</option>
                </select>
              </div>
            </div>
          </div>

          {/* Sub-Panel: Date Window Filters */}
          <div className="pt-3 border-t border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-gray-500 whitespace-nowrap">From:</span>
                <input 
                  type="date"
                  value={startDate}
                  min="2026-04-01"
                  max={todayString}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="p-2 border border-gray-300 rounded-lg bg-white text-xs outline-none focus:border-green-600 text-gray-700"
                />
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-gray-500 whitespace-nowrap">To:</span>
                <input 
                  type="date"
                  value={endDate}
                  min="2026-04-01"
                  max={todayString}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="p-2 border border-gray-300 rounded-lg bg-white text-xs outline-none focus:border-green-600 text-gray-700"
                />
              </div>
            </div>

            <div className="flex items-center justify-between sm:justify-end gap-3 w-full sm:w-auto">
              <span className="text-xs text-gray-400 font-medium italic">
                Showing {filteredComplaints.length} of {totalCount} total entries
              </span>
              {(searchTerm || statusFilter !== 'all' || urgencyFilter !== 'all' || startDate || endDate) && (
                <button
                  onClick={resetFilters}
                  className="text-xs font-semibold text-red-600 hover:text-red-800 bg-red-50 hover:bg-red-100 px-3 py-1.5 rounded-lg transition-colors"
                >
                  Clear System Filters
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Data Log Table */}
        <div className="bg-white rounded-xl shadow-sm overflow-hidden border border-gray-200">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-200 text-xs font-bold text-gray-500 uppercase tracking-wider">
                  <th className="p-4">ID</th>
                  <th className="p-4">Client/User ID</th>
                  <th className="p-4">Category</th>
                  <th className="p-4">Urgency</th>
                  <th className="p-4">Date Filed</th>
                  <th className="p-4">Status</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="text-sm divide-y divide-gray-100">
                {filteredComplaints.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="p-8 text-center text-gray-400 font-medium">
                      No matching incidents or complaints logged in this view.
                    </td>
                  </tr>
                ) : (
                  filteredComplaints.map((complaint) => {
                    const isExpanded = expandedRow === complaint.id;
                    return (
                      <React.Fragment key={complaint.id}>
                        <tr className={`hover:bg-gray-50/70 transition-colors ${isExpanded ? 'bg-green-50/20' : ''}`}>
                          <td className="p-4 font-mono font-semibold text-gray-600">#{complaint.id}</td>
                          <td className="p-4 font-medium text-gray-700">Client ({complaint.submitted_by})</td>
                          <td className="p-4">
                            <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-slate-100 text-slate-800">
                              {complaint.category}
                            </span>
                          </td>
                          <td className="p-4">
                            <span className={`px-2.5 py-1 text-xs font-bold rounded-full 
                              ${complaint.urgency === 'Critical' || complaint.urgency === 'High' 
                                ? 'bg-red-100 text-red-700' 
                                : complaint.urgency === 'Medium' 
                                ? 'bg-amber-100 text-amber-800' 
                                : 'bg-blue-100 text-blue-700'}`}
                            >
                              {complaint.urgency || 'Medium'}
                            </span>
                          </td>
                          <td className="p-4 text-gray-500">
                            {complaint.created_at ? new Date(complaint.created_at).toLocaleDateString() : 'N/A'}
                          </td>
                          <td className="p-4">
                            <span className={`px-2 py-0.5 text-xs font-semibold rounded capitalize ${
                              complaint.status === 'pending' 
                                ? 'bg-amber-100 text-amber-800 border border-amber-300' 
                                : complaint.status === 'investigating'
                                ? 'bg-blue-100 text-blue-800 border border-blue-300'
                                : 'bg-green-100 text-green-800 border border-green-300'
                            }`}>
                              {complaint.status}
                            </span>
                          </td>
                          <td className="p-4 text-right">
                            <button
                              onClick={() => toggleRow(complaint.id)}
                              className="text-green-700 hover:text-green-900 font-semibold text-xs bg-green-50 hover:bg-green-100 px-3 py-1.5 rounded-lg transition-all"
                            >
                              {isExpanded ? 'Close Panel' : 'Review & Reply'}
                            </button>
                          </td>
                        </tr>
                        
                        {/* Expanded details view panel */}
                        {isExpanded && (
                          <tr className="bg-gray-50/50">
                            <td colSpan="7" className="p-5 border-t border-b border-gray-200">
                              <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm max-w-4xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-6">
                                
                                {/* Left Side: Original Narrative Details */}
                                <div>
                                  <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">
                                    Client Narrative Statement & Context:
                                  </h4>
                                  <div className="bg-gray-50 p-4 rounded-xl border text-gray-700 whitespace-pre-wrap leading-relaxed text-[14px] min-h-[160px]">
                                    {complaint.narrative}
                                  </div>
                                  {complaint.reviewed_at && (
                                    <p className="text-[11px] text-gray-400 mt-2">
                                      Last processed feedback entry stamp:{' '}
                                      {new Date(complaint.reviewed_at).toLocaleString()}
                                    </p>
                                  )}
                                </div>

                                {/* Right Side: Live Feedback Submission Portal */}
                                <div className="border-t md:border-t-0 md:border-l border-gray-200 pt-4 md:pt-0 md:pl-6">
                                  <h4 className="text-xs font-bold text-green-800 uppercase tracking-wider mb-3">
                                    Publish Operational Resolution
                                  </h4>
                                  
                                  <form onSubmit={(e) => handleFeedbackSubmit(e, complaint.id)} className="space-y-3">
                                    <div>
                                      <label className="block text-xs font-semibold text-gray-500 mb-1">
                                        Update Progress Status
                                      </label>
                                      <select 
                                        name="status" 
                                        defaultValue={complaint.status || 'pending'}
                                        className="w-full p-2 text-sm bg-white border border-gray-300 rounded-lg outline-none focus:border-green-600 text-gray-800 font-medium"
                                      >
                                        <option value="pending">Pending Action</option>
                                        <option value="investigating">Under Investigation</option>
                                        <option value="resolved">Resolved / Closed</option>
                                      </select>
                                    </div>

                                    <div>
                                      <label className="block text-xs font-semibold text-gray-500 mb-1">
                                        Short Feedback Note (Visible to Client Dashboard)
                                      </label>
                                      <textarea 
                                        name="feedback"
                                        rows="3"
                                        maxLength="500"
                                        placeholder="Type a concise update (e.g., Patrol team checked main area at 2200h. Guard changed shift safely.)"
                                        defaultValue={complaint.supervisor_feedback || ''}
                                        className="w-full p-2.5 text-sm border border-gray-300 rounded-lg outline-none focus:border-green-600 text-gray-900 placeholder-gray-400"
                                        required
                                      />
                                    </div>

                                    <button 
                                      type="submit"
                                      disabled={submittingFeedbackId === complaint.id}
                                      className={`w-full bg-[#007A33] hover:bg-[#006429] text-white font-semibold text-sm py-2.5 px-4 rounded-lg transition-colors duration-150
                                        ${submittingFeedbackId === complaint.id ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer'}`}
                                    >
                                      {submittingFeedbackId === complaint.id ? 'Syncing Logs...' : 'Transmit Feedback to Client'}
                                    </button>
                                  </form>
                                </div>

                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

      </div>
    </div>
  );
};

export default SupervisorComplaintsView;