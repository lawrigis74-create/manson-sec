// src/pages/Report.jsx
import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { 
  FileText, Download, Calendar, Filter, Users, Clock, Shield, 
  TrendingUp, DollarSign, AlertTriangle 
} from 'lucide-react';
import axios from 'axios';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  BarChart, Bar, PieChart, Pie, Cell
} from 'recharts';

const Report = () => {
  const { user, token } = useAuth();
  const role = user?.role?.toLowerCase() || '';

  const [period, setPeriod] = useState('daily'); // daily, weekly, monthly, annual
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
      return [...base, { key: 'incident-details', label: 'Incident Details' }];
    }

    if (['sales', 'marketing'].includes(role)) {
      return [{ key: 'client-wise', label: 'Client-wise Performance' }, { key: 'revenue', label: 'Revenue Overview' }];
    }

    return base;
  };

  const allowedTypes = getAllowedReportTypes();

  // Fetch real data from backend
  const fetchReports = async () => {
    setLoading(true);
    setError("");

    try {
      const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5001';
      const response = await axios.get(`${API_BASE}/api/reports`, {
        headers: { Authorization: `Bearer ${token}` },
        params: { 
          period, 
          type: activeReportType,
          from: '2026-04-01', // You can make this dynamic later
          to: '2026-04-13'
        }
      });

      setReportsData(response.data.reports || []);
      setChartData(response.data.chartData || []);
    } catch (err) {
      console.error("Failed to fetch reports:", err);
      setError("Failed to load reports. Showing sample data.");

      // Fallback mock data
      setReportsData([
        { date: "2026-04-12", guards: 48, active: 44, incidents: 2, completion: 91 },
        { date: "2026-04-11", guards: 50, active: 47, incidents: 1, completion: 94 },
        { date: "2026-04-10", guards: 45, active: 42, incidents: 4, completion: 88 },
      ]);

      setChartData([
        { name: "Apr 10", value: 88 },
        { name: "Apr 11", value: 94 },
        { name: "Apr 12", value: 91 },
      ]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReports();
  }, [period, activeReportType]);

  const exportReport = (format) => {
    alert(`Exporting ${activeReportType} report as ${format.toUpperCase()} for ${period} period...`);
    // Connect to real export endpoint later
  };

  const COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#ef4444'];

  return (
    <div className="min-h-screen p-6 text-white bg-gradient-to-br from-gray-950 via-gray-900 to-black">
      <div className="mx-auto max-w-7xl">
        <div className="flex items-center justify-between mb-10">
          <div className="flex items-center gap-4">
            <FileText className="w-10 h-10 text-emerald-400" />
            <div>
              <h1 className="text-4xl font-bold">Reports & Analytics</h1>
              <p className="text-gray-400">Role: <span className="capitalize">{role}</span></p>
            </div>
          </div>

          <div className="flex gap-3">
            <button onClick={() => exportReport('pdf')} className="flex items-center gap-2 px-6 py-3 bg-emerald-600 hover:bg-emerald-700 rounded-2xl">
              <Download size={20} /> PDF
            </button>
            <button onClick={() => exportReport('excel')} className="flex items-center gap-2 px-6 py-3 bg-gray-700 hover:bg-gray-600 rounded-2xl">
              <Download size={20} /> Excel
            </button>
          </div>
        </div>

        {/* Period & Report Type Filters */}
        <div className="flex flex-wrap gap-6 p-6 mb-8 bg-gray-900 border border-gray-700 rounded-3xl">
          <div>
            <p className="mb-2 text-sm text-gray-400">Period</p>
            <div className="flex gap-2">
              {['daily', 'weekly', 'monthly', 'annual'].map((p) => (
                <button
                  key={p}
                  onClick={() => setPeriod(p)}
                  className={`px-5 py-2 rounded-2xl capitalize transition ${period === p ? 'bg-emerald-600' : 'bg-gray-800 hover:bg-gray-700'}`}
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
                  className={`px-5 py-2 rounded-2xl text-sm transition ${activeReportType === type.key ? 'bg-emerald-600 text-white' : 'bg-gray-800 hover:bg-gray-700'}`}
                >
                  {type.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Charts Section */}
        <div className="grid grid-cols-1 gap-8 mb-10 lg:grid-cols-2">
          <div className="p-8 bg-gray-900 border border-gray-700 rounded-3xl">
            <h3 className="flex items-center gap-3 mb-6 text-xl font-semibold">
              <TrendingUp className="text-emerald-400" /> Performance Trend
            </h3>
            <ResponsiveContainer width="100%" height={320}>
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                <XAxis dataKey="name" stroke="#9ca3af" />
                <YAxis stroke="#9ca3af" />
                <Tooltip />
                <Line type="monotone" dataKey="value" stroke="#10b981" strokeWidth={3} dot={{ fill: '#10b981' }} />
              </LineChart>
            </ResponsiveContainer>
          </div>

          <div className="p-8 bg-gray-900 border border-gray-700 rounded-3xl">
            <h3 className="flex items-center gap-3 mb-6 text-xl font-semibold">
              <Shield className="text-emerald-400" /> Incident Distribution
            </h3>
            <ResponsiveContainer width="100%" height={320}>
              <PieChart>
                <Pie
                  data={[
                    { name: 'Patrol', value: 45 },
                    { name: 'Incidents', value: 25 },
                    { name: 'Client Issues', value: 20 },
                    { name: 'Other', value: 10 },
                  ]}
                  cx="50%" cy="50%" outerRadius={110}
                  fill="#8884d8" dataKey="value"
                >
                  {COLORS.map((color, index) => (
                    <Cell key={`cell-${index}`} fill={color} />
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
            <h2 className="text-2xl font-semibold capitalize">{activeReportType.replace('-', ' ')} Report</h2>
            <p className="text-gray-400">Period: {period.toUpperCase()}</p>
          </div>

          {loading ? (
            <div className="flex justify-center py-20">
              <div className="w-12 h-12 border-4 rounded-full animate-spin border-emerald-500 border-t-transparent"></div>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-800">
                  <tr>
                    <th className="px-6 py-5 text-left">Date / Period</th>
                    <th className="px-6 py-5 text-left">Guards Deployed</th>
                    <th className="px-6 py-5 text-left">Active Shifts</th>
                    <th className="px-6 py-5 text-left">Incidents</th>
                    <th className="px-6 py-5 text-left">Completion Rate</th>
                    <th className="px-6 py-5 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-800">
                  {reportsData.map((item, index) => (
                    <tr key={index} className="hover:bg-gray-800/50">
                      <td className="px-6 py-5">{item.date}</td>
                      <td className="px-6 py-5">{item.guards || item.totalGuards}</td>
                      <td className="px-6 py-5">{item.active}</td>
                      <td className="px-6 py-5 text-red-400">{item.incidents}</td>
                      <td className="px-6 py-5">{item.completion || item.completionRate}%</td>
                      <td className="px-6 py-5 text-center">
                        <button className="text-emerald-400 hover:underline">View Details</button>
                      </td>
                    </tr>
                  ))}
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