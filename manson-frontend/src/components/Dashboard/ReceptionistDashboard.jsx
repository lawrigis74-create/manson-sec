// src/pages/ReceptionistDashboard.jsx
import React, { useState, useEffect } from 'react';
import { useAuth } from "../../context/AuthContext";
import { 
  Users, Clipboard, Eye, Download, RefreshCw, 
  AlertCircle, Badge, LogIn, Clock 
} from 'lucide-react';

const ReceptionistDashboard = () => {
  const { user } = useAuth();
  
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [recentVisitors, setRecentVisitors] = useState([]);

  // Fetch Reports
  const fetchReports = async () => {
    setLoading(true);
    setError(null);

    try {
      const token = localStorage.getItem('token');
      const res = await fetch('/api/reports/all', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (!res.ok) throw new Error('Failed to load reports');

      const data = await res.json();
      setReports(Array.isArray(data.reports) ? data.reports : []);
    } catch (err) {
      console.error(err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Fetch Recent Visitors (You can adjust endpoint later)
  const fetchRecentVisitors = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('/api/visitor-badges/recent', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setRecentVisitors(data.slice(0, 5));
      }
    } catch (err) {
      console.error("Failed to fetch visitors", err);
    }
  };

  useEffect(() => {
    fetchReports();
    fetchRecentVisitors();
  }, []);

  const recentReports = reports.slice(0, 8);

  const handleView = (id, type) => {
    window.open(`/api/reports/${type?.toLowerCase() || 'general'}/${id}`, '_blank');
  };

  const handleDownload = (id, type, title) => {
    const token = localStorage.getItem('token');
    const link = document.createElement('a');
    link.href = `/api/reports/${type?.toLowerCase() || 'general'}/${id}/download?token=${token}`;
    link.download = title ? `${title}.pdf` : 'report.pdf';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="min-h-screen bg-[#f6f8f7] p-8">
      <div className="mx-auto max-w-7xl">
        {/* Header */}
        <div className="flex items-center justify-between mb-10">
          <div>
            <h1 className="flex items-center gap-3 text-4xl font-bold text-green-900">
              <Users size={38} className="text-green-700" />
              Receptionist Dashboard
            </h1>
            <p className="mt-2 text-green-700">Welcome back, {user?.first_name || 'Receptionist'}</p>
          </div>

          <button
            onClick={() => { fetchReports(); fetchRecentVisitors(); }}
            className="flex items-center gap-3 px-6 py-3 text-white transition-all bg-green-700 hover:bg-green-800 rounded-2xl"
          >
            <RefreshCw size={20} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
          {/* Quick Stats */}
          <div className="grid grid-cols-1 gap-6 lg:col-span-3 md:grid-cols-3">
            <div className="p-6 bg-white border border-green-100 shadow-sm rounded-3xl">
              <div className="flex items-center gap-4">
                <div className="p-4 bg-green-100 rounded-2xl">
                  <Badge size={28} className="text-green-700" />
                </div>
                <div>
                  <p className="text-sm text-green-600">Today's Check-ins</p>
                  <p className="text-4xl font-bold text-green-900">{recentVisitors.length}</p>
                </div>
              </div>
            </div>

            <div className="p-6 bg-white border border-green-100 shadow-sm rounded-3xl">
              <div className="flex items-center gap-4">
                <div className="p-4 bg-green-100 rounded-2xl">
                  <Clipboard size={28} className="text-green-700" />
                </div>
                <div>
                  <p className="text-sm text-green-600">Recent Reports</p>
                  <p className="text-4xl font-bold text-green-900">{reports.length}</p>
                </div>
              </div>
            </div>

            <div className="p-6 bg-white border border-green-100 shadow-sm rounded-3xl">
              <div className="flex items-center gap-4">
                <div className="p-4 bg-green-100 rounded-2xl">
                  <LogIn size={28} className="text-green-700" />
                </div>
                <div>
                  <p className="text-sm text-green-600">Active Visitors</p>
                  <p className="text-4xl font-bold text-green-900">12</p>
                </div>
              </div>
            </div>
          </div>

          {/* Recent Reports */}
          <div className="p-6 bg-white border border-green-100 shadow-sm lg:col-span-2 rounded-3xl">
            <h2 className="flex items-center gap-3 mb-6 text-2xl font-semibold text-green-900">
              <Clipboard size={26} /> Recent Reports
            </h2>

            {loading ? (
              <div className="flex items-center justify-center h-80">
                <RefreshCw size={40} className="text-green-600 animate-spin" />
              </div>
            ) : error ? (
              <div className="flex flex-col items-center justify-center text-red-600 h-80">
                <AlertCircle size={50} />
                <p className="mt-4">{error}</p>
                <button onClick={fetchReports} className="px-6 py-3 mt-6 text-white bg-green-700 rounded-2xl">
                  Try Again
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-green-100">
                      <th className="px-4 py-4 font-semibold text-left text-green-800">Report</th>
                      <th className="px-4 py-4 font-semibold text-left text-green-800">Type</th>
                      <th className="px-4 py-4 font-semibold text-left text-green-800">Date</th>
                      <th className="px-4 py-4 font-semibold text-center text-green-800">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-green-100">
                    {recentReports.map((report, idx) => (
                      <tr key={report.id || idx} className="hover:bg-green-50">
                        <td className="px-4 py-4 font-medium text-green-900">{report.title}</td>
                        <td className="px-4 py-4">
                          <span className="px-3 py-1 text-xs text-green-700 bg-green-100 rounded-full">
                            {report.reportType}
                          </span>
                        </td>
                        <td className="px-4 py-4 text-sm text-green-600">
                          {new Date(report.created_at || report.date).toLocaleDateString('en-GB')}
                        </td>
                        <td className="px-4 py-4 text-center">
                          <div className="flex justify-center gap-4">
                            <button onClick={() => handleView(report.id, report.reportType)} className="text-green-700 hover:text-green-900">
                              <Eye size={20} />
                            </button>
                            <button onClick={() => handleDownload(report.id, report.reportType, report.title)} className="text-green-700 hover:text-green-900">
                              <Download size={20} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Recent Visitors Sidebar */}
          <div className="p-6 bg-white border border-green-100 shadow-sm rounded-3xl">
            <h2 className="flex items-center gap-3 mb-6 text-2xl font-semibold text-green-900">
              <LogIn size={26} /> Recent Check-ins
            </h2>

            {recentVisitors.length > 0 ? (
              <div className="space-y-4">
                {recentVisitors.map((visitor, i) => (
                  <div key={i} className="flex items-center gap-4 p-4 bg-green-50 rounded-2xl">
                    <div className="flex items-center justify-center w-12 h-12 bg-green-200 rounded-full">
                      👤
                    </div>
                    <div className="flex-1">
                      <p className="font-medium">{visitor.visitor_name}</p>
                      <p className="text-sm text-green-600">{visitor.company}</p>
                    </div>
                    <div className="text-xs text-green-600">
                      {new Date(visitor.check_in_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="py-8 text-center text-green-600">No recent visitors</p>
            )}

            <button 
              onClick={() => window.location.href = '/visitor-checkin'}
              className="w-full py-4 mt-6 font-medium text-white transition bg-green-700 hover:bg-green-800 rounded-2xl"
            >
              New Visitor Check-in
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ReceptionistDashboard;