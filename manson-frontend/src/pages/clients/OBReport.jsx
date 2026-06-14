import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Shield, AlertTriangle, RefreshCw, Search } from 'lucide-react';

const OBReport = () => {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');
  
  // Default to today's date format (YYYY-MM-DD)
  const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [endDate, setEndDate] = useState(new Date().toISOString().split('T')[0]);

  const fetchOBLogs = async () => {
    setLoading(true);
    setError(null);
    try {
      const token = localStorage.getItem('token'); 
      
      // Axios request directed toward port 5001 matching the updated server schema
      const response = await axios.get('http://localhost:5001/api/reports', {
        headers: {
          Authorization: `Bearer ${token}`
        },
        params: {
          startDate,
          endDate,
          search: search.trim()
        }
      });

      // Safely access backend's wrapped object schema: response.data.data
      if (response.data && response.data.success) {
        setLogs(response.data.data || []);
      } else {
        setLogs([]);
        setError('Unexpected payload format received from the API.');
      }
    } catch (err) {
      console.error('Fetch OB logs layout error:', err);
      setError('Failed to load occurrence logs. Please check your connection and try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOBLogs();
  }, [startDate, endDate]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchOBLogs();
  };

  return (
    <div className="min-h-screen p-6 mx-auto space-y-6 max-w-7xl bg-gray-50">
      {/* Header Widget */}
      <div className="flex flex-col items-start justify-between gap-4 p-6 text-white shadow-md bg-emerald-700 rounded-xl md:flex-row md:items-center">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold tracking-wide">
            <Shield className="w-6 h-6" /> Digital Occurrence Book
          </h1>
          <p className="mt-1 text-sm text-emerald-100">Site Activity & Security Log</p>
        </div>
        
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center bg-emerald-800 rounded-lg px-3 py-1.5 border border-emerald-600">
            <span className="mr-2 text-xs font-medium text-emerald-200">Report Date:</span>
            <input 
              type="date" 
              value={startDate} 
              onChange={(e) => setStartDate(e.target.value)}
              className="text-sm text-white bg-transparent cursor-pointer focus:outline-none scheme-dark"
            />
          </div>
          <button 
            onClick={fetchOBLogs}
            disabled={loading}
            className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-800 text-white text-sm font-medium px-4 py-2 rounded-lg transition-all shadow-sm disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* Filter and Search Layout Grid */}
      <div className="flex flex-col items-center justify-between gap-4 p-4 bg-white border border-gray-200 shadow-sm rounded-xl sm:flex-row">
        <form onSubmit={handleSearchSubmit} className="relative w-full sm:max-w-md">
          <input 
            type="text"
            placeholder="Search description, staff name..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full py-2 pl-10 pr-4 text-sm transition-all border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
          />
          <Search className="absolute w-4 h-4 text-gray-400 left-3 top-3" />
        </form>
        <div className="text-sm font-medium text-gray-500">
          <span className="font-bold text-emerald-600">{logs.length}</span> entries listed
        </div>
      </div>

      {/* Main Status Views / Data Display Box */}
      {loading ? (
        <div className="flex flex-col items-center justify-center p-12 space-y-3 text-center bg-white border shadow-sm rounded-xl">
          <RefreshCw className="w-8 h-8 text-emerald-600 animate-spin" />
          <p className="text-sm font-medium text-gray-500">Querying secure logs database...</p>
        </div>
      ) : error ? (
        <div className="flex flex-col items-center justify-center max-w-xl p-12 mx-auto space-y-4 text-center bg-white border shadow-sm rounded-xl">
          <div className="p-3 rounded-full bg-red-50">
            <AlertTriangle className="w-8 h-8 text-red-500" />
          </div>
          <p className="text-base font-semibold text-red-600">{error}</p>
          <button 
            onClick={fetchOBLogs}
            className="px-6 py-2 text-sm font-medium text-white transition-all bg-red-600 rounded-lg shadow hover:bg-red-700 active:bg-red-800"
          >
            Try Again
          </button>
        </div>
      ) : logs.length === 0 ? (
        <div className="p-16 text-sm font-medium text-center text-gray-400 bg-white border shadow-sm rounded-xl">
          No occurrence reports found within the selected target range.
        </div>
      ) : (
        <div className="overflow-hidden bg-white border border-gray-200 shadow-sm rounded-xl">
          <table className="w-full text-sm text-left text-gray-600 border-collapse">
            <thead className="text-xs font-semibold text-gray-700 uppercase bg-gray-100 border-b">
              <tr>
                <th className="px-6 py-3.5">Log ID</th>
                <th className="px-6 py-3.5">Staff Name</th>
                <th className="px-6 py-3.5">Location ID</th>
                <th className="px-6 py-3.5">Shift Type</th>
                <th className="px-6 py-3.5">Description</th>
                <th className="px-6 py-3.5">Time Logged</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {logs.map((log) => (
                <tr key={log.id} className="transition-colors hover:bg-gray-50">
                  <td className="px-6 py-4 font-mono font-bold text-gray-900">#OB-{log.id}</td>
                  <td className="px-6 py-4 font-medium text-gray-800">{log.staffName || log.staff_id || 'Unknown Staff'}</td>
                  <td className="px-6 py-4 font-medium">{log.location}</td>
                  <td className="px-6 py-4">
                    <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                      log.shift_type?.toLowerCase() === 'night' ? 'bg-indigo-50 text-indigo-700' : 'bg-amber-50 text-amber-700'
                    }`}>
                      {log.shift_type}
                    </span>
                  </td>
                  <td className="max-w-xs px-6 py-4 text-gray-500 truncate" title={log.description}>
                    {log.description}
                  </td>
                  <td className="px-6 py-4 text-xs font-medium text-gray-400">
                    {log.createdAt ? new Date(log.createdAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) : 'N/A'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default OBReport;