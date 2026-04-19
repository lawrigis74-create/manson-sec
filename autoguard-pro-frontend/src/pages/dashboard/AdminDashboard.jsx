// src/components/AdminDashboard.jsx
import React, { useState, useEffect } from 'react';
import { 
  Users, UserCheck, Shield, DollarSign, AlertTriangle, FileText, 
  Clock, Calendar, TrendingUp, TrendingDown, Bell, Search, Menu, X, 
  Home, UserCog, Ticket, BarChart3, Settings 
} from 'lucide-react';
import { 
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend 
} from 'recharts';

const API_BASE_URL = 'http://localhost:5001';

const AdminDashboard = () => {
  const [stats, setStats] = useState({
    totalClients: 0, totalStaff: 0, totalGuards: 0,
    pendingAdvances: 0, pendingIncidents: 0, openTickets: 0,
    todayAttendance: 0, activeShifts: 0,
  });

  const [recentActivity, setRecentActivity] = useState([]);
  const [recentClients, setRecentClients] = useState([]);
  const [advanceWindowLogs, setAdvanceWindowLogs] = useState([]);
  const [roleData, setRoleData] = useState([]);
  const [activityData, setActivityData] = useState([]);

  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(true); // Default to dark for modern pro feel
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const getToken = () => localStorage.getItem('token');

  const fetchWithAuth = async (url) => {
    const token = getToken();
    if (!token) throw new Error("No authentication token found. Please login again.");

    const res = await fetch(url, {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });

    if (res.status === 401) throw new Error("Session expired. Please login again.");
    if (!res.ok) throw new Error(`Server error: ${res.status}`);
    return res.json();
  };

  useEffect(() => {
    const loadDashboard = async () => {
      try {
        setLoading(true);
        setError(null);

        const token = getToken();
        if (!token) throw new Error("Please login to access the dashboard.");

        const statsData = await fetchWithAuth(`${API_BASE_URL}/api/dashboard/stats`);
        setStats(statsData);

        const [activityRes, clientsRes, logsRes, rolesRes] = await Promise.allSettled([
          fetchWithAuth(`${API_BASE_URL}/api/dashboard/recent-activity`).catch(() => []),
          fetchWithAuth(`${API_BASE_URL}/api/clients/recent`).catch(() => []),
          fetchWithAuth(`${API_BASE_URL}/api/advance-window-logs`).catch(() => []),
          fetchWithAuth(`${API_BASE_URL}/api/roles/distribution`).catch(() => []),
        ]);

        setRecentActivity(Array.isArray(activityRes.value) ? activityRes.value : []);
        setRecentClients(Array.isArray(clientsRes.value) ? clientsRes.value : []);
        setAdvanceWindowLogs(Array.isArray(logsRes.value) ? logsRes.value : []);
        
        setRoleData(Array.isArray(rolesRes.value) && rolesRes.value.length > 0 
          ? rolesRes.value 
          : [
              { name: 'Guards', value: 45, color: '#f59e0b' },
              { name: 'Staff', value: 28, color: '#10b981' },
              { name: 'Admin', value: 7, color: '#3b82f6' }
            ]
        );

        setActivityData([
          { name: 'Mon', guards: 42, clients: 12 },
          { name: 'Tue', guards: 38, clients: 15 },
          { name: 'Wed', guards: 45, clients: 9 },
          { name: 'Thu', guards: 52, clients: 18 },
          { name: 'Fri', guards: 47, clients: 14 },
        ]);

      } catch (err) {
        console.error("Dashboard error:", err);
        setError(err.message || "Failed to load dashboard.");
      } finally {
        setLoading(false);
      }
    };

    loadDashboard();
  }, []);

  const StatCard = ({ title, value, icon: Icon, color = 'blue', trend, trendValue }) => (
    <div className="relative p-6 overflow-hidden transition-all duration-300 bg-white border border-gray-200 shadow-sm group dark:bg-gray-900 dark:border-gray-800 rounded-3xl hover:shadow-xl">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-gray-500 dark:text-gray-400">{title}</p>
          <p className="mt-3 text-4xl font-semibold tracking-tighter text-gray-900 dark:text-white">
            {typeof value === 'number' ? value.toLocaleString() : value}
          </p>
        </div>
        <div className={`p-4 rounded-2xl bg-gradient-to-br from-${color}-500 to-${color}-600 text-white shadow-lg`}>
          <Icon size={32} />
        </div>
      </div>

      {trend && (
        <div className={`mt-6 flex items-center gap-2 text-sm font-medium ${trend.includes('+') || trend.includes('↑') ? 'text-emerald-600' : 'text-red-600'}`}>
          {trend.includes('+') || trend.includes('↑') ? <TrendingUp size={18} /> : <TrendingDown size={18} />}
          <span>{trend}</span>
          {trendValue && <span className="text-gray-500">this week</span>}
        </div>
      )}
    </div>
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen text-white bg-gray-950">
        <div className="flex flex-col items-center">
          <div className="w-10 h-10 border-4 border-blue-600 rounded-full border-t-transparent animate-spin"></div>
          <p className="mt-4 text-gray-400">Loading secure dashboard...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-screen p-8 text-red-400 bg-gray-950">
        <div className="max-w-md text-center">
          <AlertTriangle size={48} className="mx-auto mb-4" />
          <p className="mb-2 text-2xl font-semibold">Access Error</p>
          <p>{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className={`min-h-screen ${isDarkMode ? 'dark bg-gray-950 text-gray-100' : 'bg-gray-50 text-gray-900'}`}>
      {/* Top Navigation */}
      <nav className="sticky top-0 z-50 border-b border-gray-200 bg-white/95 dark:bg-gray-900/95 backdrop-blur-lg dark:border-gray-800">
        <div className="flex items-center justify-between px-6 py-4 mx-auto max-w-7xl">
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setIsSidebarOpen(!isSidebarOpen)} 
              className="p-2 lg:hidden rounded-xl hover:bg-gray-100 dark:hover:bg-gray-800"
            >
              <Menu size={24} />
            </button>
            <div className="flex items-center gap-3">
              <div className="flex items-center justify-center w-9 h-9 bg-gradient-to-br from-blue-600 to-indigo-600 rounded-2xl">
                <Shield size={22} className="text-white" />
              </div>
              <h1 className="text-2xl font-bold tracking-tight">AutoGuard Pro</h1>
            </div>
          </div>

          <div className="flex-1 hidden max-w-xl mx-8 md:block">
            <div className="relative">
              <Search className="absolute left-4 top-3.5 text-gray-400" size={20} />
              <input 
                type="text" 
                placeholder="Search clients, guards, incidents..." 
                className="w-full py-3 text-sm bg-gray-100 border border-transparent pl-11 dark:bg-gray-800 rounded-2xl focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button className="relative p-3 transition-colors rounded-2xl hover:bg-gray-100 dark:hover:bg-gray-800">
              <Bell size={22} />
              <span className="absolute top-2 right-2 w-4 h-4 bg-red-500 text-[10px] flex items-center justify-center rounded-full">3</span>
            </button>

            <button 
              onClick={() => setIsDarkMode(!isDarkMode)} 
              className="p-3 transition-colors rounded-2xl hover:bg-gray-100 dark:hover:bg-gray-800"
            >
              {isDarkMode ? '☀️' : '🌙'}
            </button>

            <div className="flex items-center gap-3 pl-6 border-l border-gray-200 dark:border-gray-700">
              <div className="text-sm text-right">
                <p className="font-semibold">Gisore</p>
                <p className="text-xs text-emerald-600">Super Admin</p>
              </div>
              <div className="flex items-center justify-center w-10 h-10 text-lg font-bold text-white shadow bg-gradient-to-br from-blue-600 to-indigo-600 rounded-2xl">G</div>
            </div>
          </div>
        </div>
      </nav>

      <div className="flex mx-auto max-w-7xl">
        {/* Sidebar */}
        {/*
        <aside className={`${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0 fixed lg:static inset-y-0 left-0 z-50 w-72 bg-white dark:bg-gray-900 border-r border-gray-200 dark:border-gray-800 transition-transform duration-300`}>
          <div className="p-6">
            <div className="flex items-center justify-between mb-8">
              <span className="text-xs font-medium tracking-widest text-gray-500 uppercase">Main Menu</span>
              <button onClick={() => setIsSidebarOpen(false)} className="lg:hidden">
                <X size={20} />
              </button>
            </div>

            <nav className="space-y-1">
              {[
                { icon: Home, label: "Dashboard", active: true },
                { icon: Users, label: "Clients & Sites" },
                { icon: UserCheck, label: "Staff Management" },
                { icon: Shield, label: "Guards & Shifts" },
                { icon: DollarSign, label: "Advances & Payroll" },
                { icon: AlertTriangle, label: "Incidents" },
                { icon: Clock, label: "Attendance" },
                { icon: Ticket, label: "Support Tickets" },
                { icon: BarChart3, label: "Analytics" },
                { icon: Settings, label: "Settings" },
              ].map((item) => (
                <a 
                  key={item.label}
                  href="#"
                  className={`flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-medium transition-all ${item.active ? 'bg-blue-600 text-white' : 'hover:bg-gray-100 dark:hover:bg-gray-800'}`}
                >
                  <item.icon size={20} />
                  {item.label}
                </a>
              ))}
            </nav>
          </div>
        </aside>
        *?}

        {/* Main Content */}
        <main className="flex-1 p-6 overflow-auto lg:p-8">
          <div className="mb-10">
            <h1 className="text-4xl font-bold tracking-tighter">Dashboard</h1>
            <p className="mt-1 text-gray-500 dark:text-gray-400">Overview • {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}</p>
          </div>

          {/* KPI Cards - First Row */}
          <div className="grid grid-cols-1 gap-6 mb-8 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard title="Total Clients" value={stats.totalClients} icon={Users} color="blue" trend="+12%" />
            <StatCard title="Total Staff" value={stats.totalStaff} icon={UserCheck} color="emerald" trend="+5%" />
            <StatCard title="Active Guards" value={stats.totalGuards} icon={Shield} color="amber" trend="98% on duty" />
            <StatCard title="Pending Advances" value={stats.pendingAdvances} icon={DollarSign} color="purple" trend="-3" />
          </div>

          {/* Second Row KPIs */}
          <div className="grid grid-cols-1 gap-6 mb-12 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard title="Pending Incidents" value={stats.pendingIncidents} icon={AlertTriangle} color="red" />
            <StatCard title="Open Tickets" value={stats.openTickets} icon={FileText} color="indigo" />
            <StatCard title="Today's Attendance" value={stats.todayAttendance} icon={Clock} color="teal" trend="94%" />
            <StatCard title="Active Shifts" value={stats.activeShifts} icon={Calendar} color="violet" />
          </div>

          {/* Charts */}
          <div className="grid grid-cols-1 gap-8 mb-12 lg:grid-cols-2">
            <div className="bg-white border border-gray-200 shadow-sm dark:bg-gray-900 dark:border-gray-800 rounded-3xl p-7">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-lg font-semibold">Weekly Activity Trend</h2>
                <div className="px-3 py-1 text-xs bg-gray-100 rounded-full dark:bg-gray-800">Guards vs Clients</div>
              </div>
              <ResponsiveContainer width="100%" height={320}>
                <LineChart data={activityData} margin={{ top: 20, right: 30, left: 20, bottom: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                  <XAxis dataKey="name" tick={{ fill: '#9ca3af' }} />
                  <YAxis tick={{ fill: '#9ca3af' }} />
                  <Tooltip contentStyle={{ backgroundColor: '#1f2937', border: 'none', borderRadius: '8px' }} />
                  <Legend />
                  <Line type="natural" dataKey="guards" stroke="#3b82f6" strokeWidth={4} dot={{ r: 5 }} />
                  <Line type="natural" dataKey="clients" stroke="#10b981" strokeWidth={4} dot={{ r: 5 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>

            <div className="bg-white border border-gray-200 shadow-sm dark:bg-gray-900 dark:border-gray-800 rounded-3xl p-7">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-lg font-semibold">Role Distribution</h2>
              </div>
              <ResponsiveContainer width="100%" height={320}>
                <PieChart>
                  <Pie
                    data={roleData}
                    cx="50%"
                    cy="50%"
                    innerRadius={85}
                    outerRadius={130}
                    dataKey="value"
                    paddingAngle={4}
                  >
                    {roleData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend verticalAlign="bottom" height={36} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Recent Activity + Quick Actions + Recent Clients */}
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            {/* Recent Activity */}
            <div className="bg-white border border-gray-200 lg:col-span-5 dark:bg-gray-900 dark:border-gray-800 rounded-3xl p-7">
              <h2 className="mb-6 text-lg font-semibold">Recent Activity</h2>
              {recentActivity.length > 0 ? (
                <div className="space-y-5">
                  {recentActivity.slice(0, 6).map((act, i) => (
                    <div key={i} className="flex gap-4 p-4 transition-colors rounded-2xl bg-gray-50 dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700">
                      <div className="mt-0.5">
                        {act.type === 'advance' && <DollarSign className="text-emerald-600" size={26} />}
                        {act.type === 'client' && <Users className="text-blue-600" size={26} />}
                        {act.type === 'incident' && <AlertTriangle className="text-red-600" size={26} />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-gray-800 dark:text-gray-200 line-clamp-2">{act.message}</p>
                        <p className="mt-1.5 text-xs text-gray-500">{act.user} • {act.time}</p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="py-12 text-center text-gray-500">No recent activity to display</p>
              )}
            </div>

            {/* Sidebar Content: Quick Actions + Recent Clients */}
            <div className="space-y-8 lg:col-span-7">
              {/* Quick Actions */}
              <div className="bg-white border border-gray-200 dark:bg-gray-900 dark:border-gray-800 rounded-3xl p-7">
                <h2 className="mb-6 text-lg font-semibold">Quick Actions</h2>
                <div className="grid grid-cols-2 gap-4">
                  {[
                    { label: "Manage Clients", desc: "Add / view sites", icon: Users, color: "blue", href: "/clients" },
                    { label: "Staff Advances", desc: "Review requests", icon: DollarSign, color: "purple", href: "/staff-advances" },
                    { label: "Incidents", desc: "View reports", icon: AlertTriangle, color: "red", href: "/incidents" },
                    { label: "Attendance", desc: "Today's clock-ins", icon: Clock, color: "teal", href: "/attendance" },
                  ].map((action) => (
                    <button
                      key={action.label}
                      onClick={() => window.location.href = action.href}
                      className={`group p-6 text-left rounded-3xl border border-transparent hover:border-${action.color}-200 dark:hover:border-${action.color}-900 bg-gray-50 dark:bg-gray-800 hover:bg-white dark:hover:bg-gray-900 transition-all`}
                    >
                      <action.icon className={`mb-4 text-${action.color}-600 group-hover:scale-110 transition-transform`} size={32} />
                      <p className="font-semibold">{action.label}</p>
                      <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">{action.desc}</p>
                    </button>
                  ))}
                </div>
              </div>

              {/* Recent Clients */}
              <div className="bg-white border border-gray-200 dark:bg-gray-900 dark:border-gray-800 rounded-3xl p-7">
                <h2 className="mb-6 text-lg font-semibold">Recent Clients</h2>
                {recentClients.length > 0 ? (
                  <div className="space-y-4">
                    {recentClients.slice(0, 5).map((c) => (
                      <div key={c.id} className="flex items-center justify-between p-5 transition-colors bg-gray-50 dark:bg-gray-800 rounded-2xl hover:bg-gray-100 dark:hover:bg-gray-700">
                        <div>
                          <p className="font-medium">{c.company_name || c.name}</p>
                          <p className="text-sm text-gray-500">{c.email}</p>
                        </div>
                        <span className="px-4 py-1 text-xs font-medium rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-900 dark:text-emerald-400">Active</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="py-12 text-center text-gray-500">No recent clients found</p>
                )}
              </div>
            </div>
          </div>

          {/* Advance Window Logs */}
          <div className="mt-12 bg-white border border-gray-200 dark:bg-gray-900 dark:border-gray-800 rounded-3xl p-7">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-lg font-semibold">Advance Window Logs</h2>
                <p className="text-sm text-gray-500">Recent open / closed actions on advance requests</p>
              </div>
            </div>
            
            {advanceWindowLogs.length > 0 ? (
              <div className="space-y-4">
                {advanceWindowLogs.map((log, i) => (
                  <div key={i} className="flex items-center justify-between p-5 bg-gray-50 dark:bg-gray-800 rounded-2xl">
                    <div className="font-medium">
                      <span className="mr-3 text-xs tracking-widest uppercase text-emerald-600">{log.action}</span>
                      by {log.performed_by}
                    </div>
                    <span className="text-sm text-gray-500 tabular-nums">
                      {new Date(log.performed_at).toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-20 text-center text-gray-500 border border-gray-300 border-dashed dark:border-gray-700 rounded-3xl">
                No recent activity in advance window logs
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
};

export default AdminDashboard;