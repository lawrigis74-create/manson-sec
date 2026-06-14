// src/pages/Report.jsx
import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { 
  FileText, Download, TrendingUp, Shield, AlertTriangle 
} from 'lucide-react';
import { reportApi } from '../config/api';

import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, BarChart, Bar
} from 'recharts';

const Report = () => {
  const { user } = useAuth();
  const role = user?.role?.toLowerCase() || 'supervisor';

  const [period, setPeriod] = useState('daily');
  const [activeReportType, setActiveReportType] = useState('daily-activity');
  const [reportsData, setReportsData] = useState([]);
  const [chartData, setChartData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Role-based allowed report types
  const getAllowedReportTypes = () => {
    const base = [
      { key: 'daily-activity', label: 'Daily Activity' },
      { key: 'guard-attendance', label: 'Guard Attendance' },
      { key: 'shift-summary', label: 'Shift Summary' },
      { key: 'incident-details', label: 'Incident Details' },
    ];

    if (['director', 'admin', 'general_manager', 'operational_manager'].includes(role)) {
      return [
        ...base,
        { key: 'client-wise', label: 'Client-wise Performance' },
        { key: 'payroll', label: 'Payroll Report' },
        { key: 'revenue', label: 'Revenue Overview' },
        { key: 'guard-performance', label: 'Guard Performance' },
      ];
    }

    if (role === 'hr') {
      return [...base, { key: 'guard-performance', label: 'Guard Performance' }, { key: 'payroll', label: 'Payroll Report' }];
    }

    if (role === 'supervisor') {
      return base;
    }

    return base;
  };

  const allowedTypes = getAllowedReportTypes();

  // Fetch reports from backend
  const fetchReports = async () => {
    setLoading(true);
    setError("");

    try {
      const data = await reportApi.getReport({
        period,
        type: activeReportType,
        from: '2025-04-01',
        to: '2026-08-20'
      });

      setReportsData(data.reports || []);
      setChartData(data.chartData || []);
    } catch (err) {
      console.error("Failed to fetch reports:", err);
      setError(err.message || "Failed to load reports. Please check your connection.");
      setReportsData([]);
      setChartData([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReports();
  }, [period, activeReportType]);

  const exportReport = (format) => {
    alert(`Exporting ${activeReportType} report as ${format.toUpperCase()} for ${period} period...`);
    // TODO: Integrate reportApi.exportReport() when backend is ready
  };

  const COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6'];

  // Dynamic table headers
  const getTableHeaders = () => {
    switch (activeReportType) {
      case 'guard-attendance':
        return ['Date', 'Total Guards', 'Present', 'Absent', 'On Time %'];
      case 'incident-details':
        return ['Date', 'Incident ID', 'Type', 'Location', 'Status', 'Reported By'];
      case 'shift-summary':
        return ['Date', 'Total Shifts', 'Assigned Guards', 'Completed', 'Coverage %'];
      case 'client-wise':
        return ['Client / Site', 'Guards Assigned', 'Incidents', 'Completion Rate', 'Revenue'];
      case 'guard-performance':
        return ['Guard Name', 'Shifts Completed', 'Incidents Handled', 'Attendance Rate', 'Score'];
      default:
        return ['Date / Period', 'Guards Deployed', 'Active Shifts', 'Incidents', 'Completion Rate'];
    }
  };

  // Dynamic row rendering
  const renderTableRow = (item, index) => {
    switch (activeReportType) {
      case 'incident-details':
        return (
          <tr key={index} className="transition-colors hover:bg-gray-800/50">
            <td className="px-6 py-5">{item.date}</td>
            <td className="px-6 py-5 font-mono text-sm">{item.incident_id}</td>
            <td className="px-6 py-5 capitalize">{item.type}</td>
            <td className="px-6 py-5">{item.location || '—'}</td>
            <td className="px-6 py-5">
              <span className={`px-3 py-1 text-xs rounded-full ${item.status === 'resolved' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                {item.status}
              </span>
            </td>
            <td className="px-6 py-5">{item.reportedBy || '—'}</td>
            <td className="px-6 py-5 text-center">
              <button className="text-emerald-400 hover:text-emerald-300">View</button>
            </td>
          </tr>
        );

      case 'client-wise':
        return (
          <tr key={index} className="transition-colors hover:bg-gray-800/50">
            <td className="px-6 py-5 font-medium">{item.client}</td>
            <td className="px-6 py-5">{item.guardsAssigned}</td>
            <td className="px-6 py-5 text-red-400">{item.incidents}</td>
            <td className="px-6 py-5">{item.completionRate}%</td>
            <td className="px-6 py-5 font-medium">KES {Number(item.revenue || 0).toLocaleString()}</td>
            <td className="px-6 py-5 text-center">
              <button className="text-emerald-400 hover:text-emerald-300">Details</button>
            </td>
          </tr>
        );

      default:
        return (
          <tr key={index} className="transition-colors hover:bg-gray-800/50">
            <td className="px-6 py-5">{item.date || item.period || '—'}</td>
            <td className="px-6 py-5">{item.guards || item.totalGuards || item.present || '—'}</td>
            <td className="px-6 py-5">{item.active || item.completed || item.assignedGuards || '—'}</td>
            <td className="px-6 py-5 text-red-400">{item.incidents || '—'}</td>
            <td className="px-6 py-5">{item.completion || item.completionRate || item.coverage || item.onTimePercent || '—'}%</td>
            <td className="px-6 py-5 text-center">
              <button className="text-emerald-400 hover:text-emerald-300">View</button>
            </td>
          </tr>
        );
    }
  };

  return (
    <div className="min-h-screen p-6 text-white bg-linear-to-br from-gray-950 via-gray-900 to-black">
      <div className="mx-auto max-w-7xl">
        {/* Header */}
        <div className="flex items-center justify-between mb-10">
          <div className="flex items-center gap-4">
            <FileText className="w-10 h-10 text-emerald-400" />
            <div>
              <h1 className="text-4xl font-bold">Reports & Analytics</h1>
              <p className="text-gray-400">Role: <span className="capitalize">{role}</span></p>
            </div>
          </div>

          <div className="flex gap-3">
            <button 
              onClick={() => exportReport('pdf')} 
              className="flex items-center gap-2 px-6 py-3 transition-colors bg-emerald-600 hover:bg-emerald-700 rounded-2xl"
            >
              <Download size={20} /> PDF
            </button>
            <button 
              onClick={() => exportReport('excel')} 
              className="flex items-center gap-2 px-6 py-3 transition-colors bg-gray-700 hover:bg-gray-600 rounded-2xl"
            >
              <Download size={20} /> Excel
            </button>
          </div>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap gap-6 p-6 mb-8 bg-gray-900 border border-gray-700 rounded-3xl">
          <div>
            <p className="mb-2 text-sm text-gray-400">Period</p>
            <div className="flex gap-2">
              {['daily', 'weekly', 'monthly', 'annual'].map((p) => (
                <button
                  key={p}
                  onClick={() => setPeriod(p)}
                  className={`px-6 py-2.5 rounded-2xl capitalize transition-all ${period === p 
                    ? 'bg-emerald-600 text-white shadow-lg' 
                    : 'bg-gray-800 hover:bg-gray-700'}`}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1">
            <p className="mb-2 text-sm text-gray-400">Report Type</p>
            <div className="flex flex-wrap gap-2">
              {allowedTypes.map((type) => (
                <button
                  key={type.key}
                  onClick={() => setActiveReportType(type.key)}
                  className={`px-5 py-2.5 rounded-2xl text-sm transition-all ${activeReportType === type.key 
                    ? 'bg-emerald-600 text-white shadow-lg' 
                    : 'bg-gray-800 hover:bg-gray-700'}`}
                >
                  {type.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {error && (
          <div className="flex items-center gap-3 p-4 mb-6 text-red-400 border border-red-700 bg-red-900/30 rounded-2xl">
            <AlertTriangle size={20} />
            {error}
          </div>
        )}

        {/* Charts Section */}
        <div className="grid grid-cols-1 gap-8 mb-10 lg:grid-cols-2">
          <div className="p-8 bg-gray-900 border border-gray-700 rounded-3xl">
            <h3 className="flex items-center gap-3 mb-6 text-xl font-semibold">
              <TrendingUp className="text-emerald-400" /> Performance Trend
            </h3>
            <ResponsiveContainer width="100%" height={340}>
              <LineChart data={chartData.length > 0 ? chartData : [{ name: 'No Data', value: 0 }]}>
                <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                <XAxis dataKey="name" stroke="#9ca3af" />
                <YAxis stroke="#9ca3af" />
                <Tooltip />
                <Line 
                  type="monotone" 
                  dataKey="value" 
                  stroke="#10b981" 
                  strokeWidth={4} 
                  dot={{ fill: '#10b981', r: 5 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>

          <div className="p-8 bg-gray-900 border border-gray-700 rounded-3xl">
            <h3 className="flex items-center gap-3 mb-6 text-xl font-semibold">
              <Shield className="text-emerald-400" /> Incident Distribution
            </h3>
            <ResponsiveContainer width="100%" height={340}>
              <PieChart>
                <Pie
                  data={chartData.length > 0 ? chartData : [{ name: 'No Data', value: 100 }]}
                  cx="50%" 
                  cy="50%" 
                  outerRadius={120}
                  dataKey="value"
                >
                  {(chartData.length > 0 ? chartData : [{ name: 'No Data', value: 100 }]).map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Detailed Report Table */}
        <div className="overflow-hidden bg-gray-900 border border-gray-700 rounded-3xl">
          <div className="flex items-center justify-between p-8 border-b border-gray-700">
            <h2 className="text-2xl font-semibold capitalize">
              {activeReportType.replace(/-/g, ' ')} Report
            </h2>
            <p className="text-gray-400">Period: {period.toUpperCase()}</p>
          </div>

          {loading ? (
            <div className="flex justify-center py-20">
              <div className="w-12 h-12 border-4 rounded-full animate-spin border-emerald-500 border-t-transparent"></div>
            </div>
          ) : reportsData.length === 0 ? (
            <div className="py-20 text-center text-gray-400">
              No data available for the selected report type and period.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-full">
                <thead className="sticky top-0 bg-gray-800">
                  <tr>
                    {getTableHeaders().map((header, i) => (
                      <th key={i} className="px-6 py-5 font-medium text-left text-gray-300">
                        {header}
                      </th>
                    ))}
                    <th className="px-6 py-5 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-800">
                  {reportsData.map((item, index) => renderTableRow(item, index))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Report;