import React, { useState, useEffect } from 'react';

const ComplaintForm = () => {
  const [formData, setFormData] = useState({
    title: '', 
    category: 'Security Breach',
    incidentDate: '',
    description: '',
    urgency: 'Medium', 
  });

  const [status, setStatus] = useState({
    loading: false,
    success: null,
    error: null,
  });

  // New state variables for tracking client complaint history
  const [history, setHistory] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [historyError, setHistoryError] = useState(null);
  const [activeTab, setActiveTab] = useState('new'); // Options: 'new' | 'history'

  // Fetch client submission history on component initialization
  useEffect(() => {
    fetchClientHistory();
  }, []);

  const fetchClientHistory = async () => {
    try {
      setLoadingHistory(true);
      const token = localStorage.getItem('token');
      // Fetching from the user-specific endpoint mapping your Express setup
      const response = await fetch('/api/complaints', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      const result = await response.json();
      
      if (result.success) {
        setHistory(result.data || []);
      } else {
        throw new Error(result.message || 'Failed to sync your historical logs.');
      }
    } catch (err) {
      setHistoryError(err.message);
    } finally {
      setLoadingHistory(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.title.trim() || !formData.description.trim()) {
      setStatus({
        loading: false,
        success: null,
        error: 'Please fill in all required fields.',
      });
      return;
    }

    setStatus({ loading: true, success: null, error: null });

    try {
      const payload = {
        category: formData.category,
        urgency: formData.urgency,
        narrative: `[Subject: ${formData.title}] ${formData.description} (Incident Date: ${formData.incidentDate || 'N/A'})`
      };

      const result = await submitComplaint(payload);
      
      if (result.success) {
        setStatus({
          loading: false,
          success: 'Complaint submitted successfully. We will review it shortly.',
          error: null,
        });
        
        setFormData({
          title: '',
          category: 'Security Breach',
          incidentDate: '',
          description: '',
          urgency: 'Medium',
        });

        // Trigger a clean state update to dynamically push the fresh log item into view
        fetchClientHistory();
      } else {
        throw new Error(result.message || 'Failed to submit complaint');
      }
    } catch (err) {
      setStatus({
        loading: false,
        success: null,
        error: err.message || 'An unexpected error occurred. Please try again.',
      });
    }
  };

  const submitComplaint = async (payload) => {
    const token = localStorage.getItem('token'); 

    const response = await fetch('/api/complaints', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}` 
      },
      body: JSON.stringify(payload),
    });

    return await response.json();
  };

  return (
    <div className="min-h-screen bg-[#f6f8f7] py-8 px-4 sm:px-6 lg:px-8 font-sans antialiased text-green-800">
      <div className="max-w-7xl mx-auto">
        
        {/* Dynamic Navigation Toggle for Mobile & Responsive layouts */}
        <div className="flex justify-between items-center border-b-2 border-[#f1f3f5] pb-5 mb-8">
          <div>
            <h2 className="text-2xl sm:text-[26px] font-bold text-[#007A33] m-0 mb-1.5">
              Manson Security Incident Center
            </h2>
            <p className="text-[15px] text-gray-600 m-0">
              File emergencies, track security audits, and view operational updates.
            </p>
          </div>
          
          {/* Layout Quick Toggles */}
          <div className="flex bg-gray-200/80 p-1 rounded-xl sm:hidden">
            <button 
              onClick={() => setActiveTab('new')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg ${activeTab === 'new' ? 'bg-white shadow-sm text-green-800' : 'text-gray-600'}`}
            >
              File Report
            </button>
            <button 
              onClick={() => setActiveTab('history')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg ${activeTab === 'history' ? 'bg-white shadow-sm text-green-800' : 'text-gray-600'}`}
            >
              Track ({history.length})
            </button>
          </div>
        </div>

        {/* Dual Panel Workspace Block */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* Left Block: Intended Complaint Submission Entry Form */}
          <div className={`lg:col-span-5 bg-white p-6 sm:p-8 rounded-2xl shadow-[0_4px_16px_rgba(0,0,0,0.04)] border border-gray-100 ${activeTab === 'history' ? 'hidden sm:block' : ''}`}>
            <h3 className="text-lg font-bold text-gray-800 mb-4 pb-2 border-b border-gray-100">
              Submit Incident Report
            </h3>
            
            <form onSubmit={handleSubmit} className="flex flex-col gap-2">
              {status.success && (
                <div className="bg-green-100 text-green-800 p-[12px_14px] rounded-lg mb-4 text-[14px] border-l-4 border-green-500">
                  {status.success}
                </div>
              )}
              {status.error && (
                <div className="bg-red-100 text-red-900 p-[12px_14px] rounded-lg mb-4 text-[14px] border-l-4 border-red-500">
                  {status.error}
                </div>
              )}

              <div className="flex flex-col mb-4">
                <label className="mb-1.5 font-semibold text-gray-700 text-[13.5px]">
                  Complaint Title / Subject <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  name="title"
                  value={formData.title}
                  onChange={handleChange}
                  placeholder="e.g., Guard post vacant during night patrol"
                  className="p-[11px_12px] rounded-lg border border-gray-300 text-[14.5px] outline-none focus:border-green-600 text-gray-900"
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
                <div className="flex flex-col">
                  <label className="mb-1.5 font-semibold text-gray-700 text-[13.5px]">
                    Category
                  </label>
                  <select
                    name="category"
                    value={formData.category}
                    onChange={handleChange}
                    className="p-[11px_12px] rounded-lg border border-gray-300 bg-white text-[14.5px] outline-none focus:border-green-600 text-gray-900"
                    required
                  >
                    <option value="Security Breach">Security Breach</option>
                    <option value="Guard Misbehavior">Guard Conduct</option>
                    <option value="Patrol Issue">Missed Patrol</option>
                    <option value="Technical Fault">System/Camera Fault</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div className="flex flex-col">
                  <label className="mb-1.5 font-semibold text-gray-700 text-[13.5px]">
                    Urgency Level
                  </label>
                  <select
                    name="urgency"
                    value={formData.urgency}
                    onChange={handleChange}
                    className="p-[11px_12px] rounded-lg border border-gray-300 bg-white text-[14.5px] outline-none focus:border-green-600 text-gray-900"
                    required
                  >
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                    <option value="Critical">Critical</option>
                  </select>
                </div>
              </div>

              <div className="flex flex-col mb-4">
                <label className="mb-1.5 font-semibold text-gray-700 text-[13.5px]">
                  Date of Incident <span className="text-red-500">*</span>
                </label>
                <input
                  type="date"
                  name="incidentDate"
                  value={formData.incidentDate}
                  onChange={handleChange}
                  max={new Date().toISOString().split('T')[0]}
                  className="p-[11px_12px] rounded-lg border border-gray-300 text-[14.5px] outline-none focus:border-green-600 text-gray-900"
                  required
                />
              </div>

              <div className="flex flex-col mb-4">
                <label className="mb-1.5 font-semibold text-gray-700 text-[13.5px]">
                  Detailed Description <span className="text-red-500">*</span>
                </label>
                <textarea
                  name="description"
                  value={formData.description}
                  onChange={handleChange}
                  placeholder="Provide timing detail, guard tags, or specific camera IDs missing coverage..."
                  rows="4"
                  className="p-[11px_12px] rounded-lg border border-gray-300 text-[14.5px] resize-y min-h-[100px] outline-none focus:border-green-600 text-gray-900"
                  required
                />
              </div>

              <button
                type="submit"
                disabled={status.loading}
                className={`w-full bg-[#007A33] hover:bg-[#006429] text-white p-[12px_24px] border-none rounded-xl text-sm font-semibold transition-all duration-150
                  ${status.loading ? 'opacity-70 cursor-not-allowed' : 'cursor-pointer active:scale-[0.99]'}`}
              >
                {status.loading ? 'Submitting Report...' : 'Transmit Secure Incident Record'}
              </button>
            </form>
          </div>

          {/* Right Block: Interactive Progress Status Tracker and Feedback Feed */}
          <div className={`lg:col-span-7 flex flex-col gap-4 ${activeTab === 'new' ? 'hidden sm:flex' : 'flex'}`}>
            <div className="flex justify-between items-center bg-white px-5 py-4 rounded-xl border border-gray-100 shadow-sm">
              <h3 className="text-md font-bold text-gray-800 m-0">
                Live Resolution Tracker ({history.length} Filed Records)
              </h3>
              <button 
                onClick={fetchClientHistory}
                className="text-xs bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold px-2.5 py-1.5 rounded-lg transition-colors border border-gray-200"
              >
                Refresh Board
              </button>
            </div>

            {loadingHistory ? (
              <div className="bg-white p-12 text-center rounded-2xl border border-gray-100 shadow-sm text-gray-400 font-medium animate-pulse">
                Syncing supervisor evaluation updates...
              </div>
            ) : historyError ? (
              <div className="bg-red-50 text-red-800 p-4 rounded-xl border border-red-200 text-sm">
                <strong>History Tracking Failure:</strong> {historyError}
              </div>
            ) : history.length === 0 ? (
              <div className="bg-white p-12 text-center rounded-2xl border border-gray-200 text-gray-400 font-medium">
                No processed incident tracking items recorded on this portal.
              </div>
            ) : (
              <div className="space-y-4 max-h-[660px] overflow-y-auto pr-1">
                {history.map((item) => (
                  <div key={item.id} className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5 hover:border-gray-300 transition-all">
                    
                    {/* Header line context inside card */}
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 pb-3 mb-3">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-xs text-gray-400">#{item.id}</span>
                        <span className="px-2 py-0.5 text-xs font-semibold rounded-full bg-slate-100 text-slate-800">
                          {item.category}
                        </span>
                      </div>
                      
                      {/* State Pills mapping supervisor toggles */}
                      <div className="flex items-center gap-2">
                        <span className={`px-2 py-0.5 text-[11px] font-bold uppercase rounded ${
                          item.status === 'pending' 
                            ? 'bg-amber-100 text-amber-800 border border-amber-200' 
                            : item.status === 'investigating'
                            ? 'bg-blue-100 text-blue-800 border border-blue-200'
                            : 'bg-green-100 text-green-800 border border-green-200'
                        }`}>
                          {item.status || 'Pending Review'}
                        </span>
                      </div>
                    </div>

                    {/* Extracted narrative description block preview */}
                    <div className="text-gray-700 text-[13.5px] leading-relaxed line-clamp-3 bg-gray-50/70 p-3 rounded-xl border border-gray-100 font-normal">
                      {item.narrative}
                    </div>

                    {/* Live Supervisor Feedback Render Target */}
                    <div className="mt-4 pt-3 border-t border-dashed border-gray-100">
                      {item.supervisor_feedback ? (
                        <div className="bg-green-50/60 border border-green-200/80 rounded-xl p-3.5">
                          <div className="flex justify-between items-center mb-1.5">
                            <span className="text-[11px] font-bold uppercase tracking-wider text-green-800 flex items-center gap-1">
                              🛡️ Supervisor Command Center Response:
                            </span>
                            {item.reviewed_at && (
                              <span className="text-[10px] text-gray-400">
                                {new Date(item.reviewed_at).toLocaleDateString()}
                              </span>
                            )}
                          </div>
                          <p className="text-gray-800 text-[13px] font-medium leading-relaxed m-0 whitespace-pre-wrap">
                            {item.supervisor_feedback}
                          </p>
                        </div>
                      ) : (
                        <div className="text-[12px] italic text-gray-400 flex items-center gap-1.5 px-1 py-0.5">
                          ⏳ Waiting for supervisor assessment and patrol validation logging...
                        </div>
                      )}
                    </div>

                  </div>
                ))}
              </div>
            )}
          </div>

        </div>

      </div>
    </div>
  );
};

export default ComplaintForm;